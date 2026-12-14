import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { createServer as createViteServer } from 'vite';
import {
  deleteJobRole,
  deleteLearningResource,
  getAdminRecentActivities,
  getAllHydratedProfiles,
  getAllJobRoles,
  getAllLearningResources,
  getAllStudentsSummary,
  getJobRoleById,
  getLearningProgress,
  getProfileById,
  getProfileByUserId,
  getRecentActivities,
  getRegisteredUserCount,
  getResourcesBySkill,
  logActivity,
  parseCsv,
  saveRecommendationsSnapshot,
  saveStudentProfile,
  setLearningProgress,
  upsertJobRole,
  upsertLearningResource,
} from './server/db/database.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';
import {
  extractProfileFromText,
  extractTextFromPdfBuffer,
} from './server/ai/nlpExtractor.ts';
import {
  analyzeSkillGaps,
  calculateProfileCompletion,
  DEFAULT_WEIGHTS,
  generateLearningRoadmap,
  recommendCareers,
  simulateWhatIfCareer,
} from './server/ai/recommendationEngine.ts';
import { SKILL_TAXONOMY } from './server/ai/taxonomy.ts';
import { askCareerAssistant } from './server/ai/careerAssistant.ts';
import { buildOpenApiSpec, renderSwaggerHtml } from './server/openapi.ts';
import type {
  JobRole,
  LearningResource,
  ProficiencyLevel,
  ScoringWeights,
  StudentProfile,
} from './server/types.ts';

function isValidHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function sanitizeWeights(raw?: Partial<ScoringWeights>): ScoringWeights {
  const req = Number(raw?.requiredSkill ?? DEFAULT_WEIGHTS.requiredSkill);
  const pref = Number(raw?.preferredSkill ?? DEFAULT_WEIGHTS.preferredSkill);
  const edu = Number(raw?.education ?? DEFAULT_WEIGHTS.education);
  const proj = Number(raw?.projectAndInterest ?? DEFAULT_WEIGHTS.projectAndInterest);
  return {
    requiredSkill: Number.isFinite(req) && req >= 0 ? Math.min(100, req) : 60,
    preferredSkill: Number.isFinite(pref) && pref >= 0 ? Math.min(100, pref) : 20,
    education: Number.isFinite(edu) && edu >= 0 ? Math.min(100, edu) : 10,
    projectAndInterest: Number.isFinite(proj) && proj >= 0 ? Math.min(100, proj) : 10,
  };
}

async function resolveProfileForRequest(
  req: AuthRequest,
  bodyProfile?: StudentProfile
): Promise<StudentProfile> {
  if (bodyProfile && typeof bodyProfile === 'object') {
    return bodyProfile;
  }
  if (req.user) {
    const existing = await getProfileByUserId(req.user.id);
    if (existing) return existing;
  }
  const fallback = await getProfileById('STU-001');
  if (fallback) return fallback;
  return {
    id: 'GUEST',
    name: 'Guest Student',
    email: 'guest@careeriq.edu',
    education: '',
    college: '',
    graduationYear: 2026,
    skills: [],
    softSkills: [],
    projects: [],
    certifications: [],
    internships: [],
    experience: '',
    interests: [],
  };
}

function sendRouteError(res: express.Response, error: unknown, fallbackMessage: string) {
  console.error(fallbackMessage, error);
  const message = error instanceof Error ? error.message : fallbackMessage;
  res.status(500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // ======================================================
  // OpenAPI & Documentation Routes
  // ======================================================
  app.get('/api/openapi.json', (_req, res) => {
    res.json(buildOpenApiSpec());
  });

  app.get('/api/docs', (_req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(renderSwaggerHtml());
  });

  app.get('/api/taxonomy', (_req, res) => {
    res.json({
      skills: SKILL_TAXONOMY.map((s) => ({
        canonical: s.canonical,
        category: s.category,
        prerequisites: s.prerequisites,
      })),
    });
  });

  // ======================================================
  // Authenticated User Session Route (Firebase Auth)
  // ======================================================
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.user!;
      let profile = await getProfileByUserId(user.id);
      if (!profile) {
        const starter = await getProfileById('STU-001');
        profile = await saveStudentProfile(user.id, {
          id: `USR-${user.id}`,
          userId: user.id,
          name: user.name,
          email: user.email,
          education: starter?.education || 'B.Tech CSE',
          college: starter?.college || 'National Institute of Technology',
          graduationYear: starter?.graduationYear || 2026,
          skills: starter?.skills || [],
          softSkills: starter?.softSkills || [],
          projects: starter?.projects || [],
          certifications: starter?.certifications || [],
          internships: starter?.internships || [],
          experience: starter?.experience || '',
          interests: starter?.interests || ['Data Scientist', 'Python Developer'],
          rawBio: starter?.rawBio || '',
        });
        await logActivity(user.id, 'Profile Initialized', `Created CareerIQ workspace for ${user.name}.`);
      }
      res.json({ user, profile });
    } catch (error) {
      sendRouteError(res, error, 'Failed to load authenticated session');
    }
  });

  // ======================================================
  // Student Profile Routes
  // ======================================================
  app.get('/api/profile', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.user!;
      let profile = await getProfileByUserId(user.id);
      if (!profile) {
        const starter = await getProfileById('STU-001');
        profile = await saveStudentProfile(user.id, {
          id: `USR-${user.id}`,
          userId: user.id,
          name: user.name,
          email: user.email,
          education: starter?.education || 'B.Tech CSE',
          college: starter?.college || '',
          graduationYear: 2026,
          skills: starter?.skills || [],
          softSkills: starter?.softSkills || [],
          projects: starter?.projects || [],
          certifications: starter?.certifications || [],
          internships: starter?.internships || [],
          experience: starter?.experience || '',
          interests: starter?.interests || [],
          rawBio: starter?.rawBio || '',
        });
      }
      const completion = calculateProfileCompletion(profile);
      const activities = await getRecentActivities(user.id, 8);
      res.json({ profile, completion, activities });
    } catch (error) {
      sendRouteError(res, error, 'Failed to fetch student profile');
    }
  });

  const handleSaveProfile = async (req: AuthRequest, res: express.Response) => {
    try {
      const user = req.user!;
      const payload = req.body as Partial<StudentProfile>;
      const existing = await getProfileByUserId(user.id);

      const nextProfile: StudentProfile = {
        id: existing?.id || `USR-${user.id}`,
        userId: user.id,
        name: String(payload.name ?? existing?.name ?? user.name).trim(),
        email: String(payload.email ?? existing?.email ?? user.email).trim(),
        education: String(payload.education ?? existing?.education ?? '').trim(),
        college: String(payload.college ?? existing?.college ?? '').trim(),
        graduationYear: Number(payload.graduationYear ?? existing?.graduationYear ?? 2026),
        skills: Array.isArray(payload.skills) ? payload.skills : existing?.skills ?? [],
        softSkills: Array.isArray(payload.softSkills)
          ? payload.softSkills
          : existing?.softSkills ?? [],
        projects: Array.isArray(payload.projects) ? payload.projects : existing?.projects ?? [],
        certifications: Array.isArray(payload.certifications)
          ? payload.certifications
          : existing?.certifications ?? [],
        internships: Array.isArray(payload.internships)
          ? payload.internships
          : existing?.internships ?? [],
        experience: String(payload.experience ?? existing?.experience ?? '').trim(),
        interests: Array.isArray(payload.interests)
          ? payload.interests
          : existing?.interests ?? [],
        rawBio: String(payload.rawBio ?? existing?.rawBio ?? '').trim(),
      };

      const saved = await saveStudentProfile(user.id, nextProfile);
      const roles = await getAllJobRoles();
      const recs = recommendCareers(saved, roles);
      await saveRecommendationsSnapshot(saved.id, recs);
      await logActivity(
        user.id,
        'Profile Updated',
        `Saved ${saved.skills.length} skills, ${saved.projects.length} projects. Top match: ${
          recs[0]?.jobTitle || 'N/A'
        } (${recs[0]?.matchPercentage ?? 0}%).`
      );

      res.json({
        profile: saved,
        completion: calculateProfileCompletion(saved),
        topRecommendations: recs.slice(0, 5),
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to save student profile');
    }
  };

  app.post('/api/profile', requireAuth, handleSaveProfile);
  app.put('/api/profile', requireAuth, handleSaveProfile);

  app.get('/api/profile/samples', async (_req, res) => {
    try {
      const sampleIds = [
        'STU-001',
        'STU-002',
        'STU-003',
        'STU-004',
        'STU-007',
        'STU-008',
        'STU-009',
        'STU-011',
      ];
      const loaded = await Promise.all(sampleIds.map((id) => getProfileById(id)));
      const samples = loaded
        .filter((p): p is StudentProfile => Boolean(p))
        .map((p) => ({
          id: p.id,
          name: p.name,
          education: p.education,
          skillCount: p.skills.length,
          topSkills: p.skills.slice(0, 4).map((s) => s.canonical),
          interests: p.interests,
        }));
      res.json({ samples });
    } catch (error) {
      sendRouteError(res, error, 'Failed to load sample profiles');
    }
  });

  app.post('/api/profile/load-sample', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.user!;
      const sampleId = String(req.body?.sampleId || 'STU-001');
      const sample = await getProfileById(sampleId);
      if (!sample) {
        res.status(404).json({ error: 'Sample profile not found.' });
        return;
      }
      const existing = await getProfileByUserId(user.id);
      const cloned: StudentProfile = {
        ...sample,
        id: existing?.id || `USR-${user.id}`,
        userId: user.id,
        email: user.email,
      };
      const saved = await saveStudentProfile(user.id, cloned);
      const roles = await getAllJobRoles();
      const recs = recommendCareers(saved, roles);
      await saveRecommendationsSnapshot(saved.id, recs);
      await logActivity(
        user.id,
        'Sample Profile Loaded',
        `Loaded ${sample.name} (${sample.education}) for live analysis.`
      );
      res.json({
        profile: saved,
        completion: calculateProfileCompletion(saved),
        topRecommendations: recs.slice(0, 5),
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to load sample profile');
    }
  });

  // ======================================================
  // AI Analysis Routes
  // ======================================================
  app.post('/api/ai/extract-skills', (req: AuthRequest, res) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const pdfBase64 = typeof req.body?.pdfBase64 === 'string' ? req.body.pdfBase64 : '';
    const fileName = typeof req.body?.fileName === 'string' ? req.body.fileName : '';

    let textToAnalyze = rawText;
    let extractedSource = 'natural-language';

    if (pdfBase64) {
      const buffer = Buffer.from(pdfBase64, 'base64');
      if (buffer.length > 5 * 1024 * 1024) {
        res.status(413).json({ error: 'Uploaded resume exceeds the 5 MB limit.' });
        return;
      }
      textToAnalyze = extractTextFromPdfBuffer(buffer);
      extractedSource = fileName.toLowerCase().endsWith('.pdf') ? 'pdf-resume' : 'text-resume';
    }

    if (!textToAnalyze || textToAnalyze.trim().length < 5) {
      res.status(400).json({ error: 'Provide profile text or upload a readable PDF/text resume.' });
      return;
    }

    const extracted = extractProfileFromText(textToAnalyze);
    res.json({
      source: extractedSource,
      extractedTextPreview: textToAnalyze.slice(0, 1200),
      extracted,
    });
  });

  app.post('/api/ai/analyze-career', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileForRequest(req, req.body?.profile);
      const weights = sanitizeWeights(req.body?.weights);
      const roles = await getAllJobRoles();
      const allRecs = recommendCareers(profile, roles, weights);
      res.json({
        weights,
        profileCompletion: calculateProfileCompletion(profile),
        topFive: allRecs.slice(0, 5),
        allRecommendations: allRecs,
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to analyze career matches');
    }
  });

  app.post('/api/ai/skill-gap', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileForRequest(req, req.body?.profile);
      const roleId = String(req.body?.roleId || 'ROLE-007');
      const role = (await getJobRoleById(roleId)) || (await getAllJobRoles())[0];
      const analysis = analyzeSkillGaps(profile, role);
      res.json({
        role,
        ...analysis,
        epistemicNotice:
          'Missing or unmentioned skills are classified as "Insufficient Information" rather than "Missing" or "Deficient".',
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to compute skill gaps');
    }
  });

  app.post('/api/ai/learning-roadmap', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileForRequest(req, req.body?.profile);
      const roleId = String(req.body?.roleId || 'ROLE-007');
      const role = (await getJobRoleById(roleId)) || (await getAllJobRoles())[0];
      const [resources, progress] = await Promise.all([
        getAllLearningResources(),
        getLearningProgress(profile.id, role.roleId),
      ]);
      const roadmap = generateLearningRoadmap(profile, role, resources, progress);
      res.json(roadmap);
    } catch (error) {
      sendRouteError(res, error, 'Failed to generate learning roadmap');
    }
  });

  app.put('/api/ai/learning-roadmap/progress', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.user!;
      const profile = await getProfileByUserId(user.id);
      if (!profile) {
        res.status(404).json({ error: 'Student profile not found.' });
        return;
      }
      const roleId = String(req.body?.roleId || '');
      const resourceId = String(req.body?.resourceId || '');
      const skill = String(req.body?.skill || '');
      const completed = Boolean(req.body?.completed);

      if (!roleId || !resourceId) {
        res.status(400).json({ error: 'roleId and resourceId are required.' });
        return;
      }
      await setLearningProgress(profile.id, roleId, resourceId, skill, completed);
      await logActivity(
        user.id,
        completed ? 'Learning Step Completed' : 'Learning Step Reopened',
        `${skill || resourceId} (${roleId})`
      );
      const progress = await getLearningProgress(profile.id, roleId);
      res.json({ ok: true, progress });
    } catch (error) {
      sendRouteError(res, error, 'Failed to update roadmap progress');
    }
  });

  app.post('/api/ai/career-simulation', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileForRequest(req, req.body?.profile);
      const targetRoleId = String(req.body?.targetRoleId || 'ROLE-007');
      const weights = sanitizeWeights(req.body?.weights);
      const rawSkills = Array.isArray(req.body?.addedSkills) ? req.body.addedSkills : [];
      const addedSkills: Array<{ skill: string; proficiency: ProficiencyLevel }> = rawSkills
        .filter((s: unknown) => s && typeof s === 'object')
        .map((s: { skill?: string; proficiency?: string }) => ({
          skill: String(s.skill || '').trim(),
          proficiency:
            s.proficiency === 'Beginner' || s.proficiency === 'Advanced'
              ? s.proficiency
              : 'Intermediate',
        }))
        .filter((s: { skill: string }) => s.skill.length > 0);

      const roles = await getAllJobRoles();
      const result = simulateWhatIfCareer(profile, roles, targetRoleId, addedSkills, weights);
      res.json(result);
    } catch (error) {
      sendRouteError(res, error, 'Failed to run career simulation');
    }
  });

  // ======================================================
  // Careers & Resources Routes
  // ======================================================
  app.get('/api/careers', async (_req, res) => {
    try {
      res.json({ roles: await getAllJobRoles() });
    } catch (error) {
      sendRouteError(res, error, 'Failed to load career roles');
    }
  });

  app.get('/api/careers/recommendations', requireAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileForRequest(req);
      const roles = await getAllJobRoles();
      const allRecs = recommendCareers(profile, roles);
      await saveRecommendationsSnapshot(profile.id, allRecs);
      res.json({
        profileCompletion: calculateProfileCompletion(profile),
        topFive: allRecs.slice(0, 5),
        allRecommendations: allRecs,
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to load career recommendations');
    }
  });

  app.post('/api/careers/compare', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const profile = await resolveProfileForRequest(req, req.body?.profile);
      const roleIds = Array.isArray(req.body?.roleIds)
        ? req.body.roleIds.map(String).slice(0, 3)
        : ['ROLE-007', 'ROLE-009'];
      const [allRoles, resources] = await Promise.all([
        getAllJobRoles(),
        getAllLearningResources(),
      ]);
      const allRecs = recommendCareers(profile, allRoles);

      const compared = roleIds
        .map((id: string) => {
          const role = allRoles.find((r) => r.roleId === id);
          const rec = allRecs.find((r) => r.roleId === id);
          if (!role || !rec) return null;
          const roadmap = generateLearningRoadmap(profile, role, resources);
          const unverifiedCount = rec.requiredSkillsUnverified.length;
          const learningDifficulty =
            unverifiedCount <= 1 ? 'Accessible' : unverifiedCount <= 3 ? 'Moderate' : 'Intensive';
          return {
            role,
            recommendation: rec,
            learningDifficulty,
            estimatedRoadmapWeeks: roadmap.totalEstimatedWeeks,
            roadmapPreview: roadmap.steps.slice(0, 4),
          };
        })
        .filter(Boolean);

      res.json({ compared });
    } catch (error) {
      sendRouteError(res, error, 'Failed to compare careers');
    }
  });

  app.get('/api/resources', async (_req, res) => {
    try {
      res.json({ resources: await getAllLearningResources() });
    } catch (error) {
      sendRouteError(res, error, 'Failed to fetch learning resources');
    }
  });

  app.get('/api/resources/:skill', async (req, res) => {
    try {
      const skill = String(req.params.skill || '').trim();
      res.json({ skill, resources: await getResourcesBySkill(skill) });
    } catch (error) {
      sendRouteError(res, error, 'Failed to fetch skill resources');
    }
  });

  // ======================================================
  // AI Career Assistant Route
  // ======================================================
  app.post('/api/chat', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const message = String(req.body?.message || '').trim();
      if (!message) {
        res.status(400).json({ error: 'Please enter a career question.' });
        return;
      }
      const history = Array.isArray(req.body?.history)
        ? req.body.history
            .filter((h: unknown) => h && typeof h === 'object')
            .map((h: { role?: string; content?: string }) => ({
              role: h.role === 'assistant' ? ('assistant' as const) : ('user' as const),
              content: String(h.content || '').slice(0, 1500),
            }))
        : [];

      const [profile, roles, resources] = await Promise.all([
        resolveProfileForRequest(req, req.body?.profile),
        getAllJobRoles(),
        getAllLearningResources(),
      ]);

      const response = await askCareerAssistant(message, history, profile, roles, resources);
      res.json(response);
    } catch (error) {
      sendRouteError(res, error, 'Failed to generate AI Career Assistant response');
    }
  });

  // ======================================================
  // Admin Dashboard Routes
  // ======================================================
  app.get('/api/admin/students', requireAdmin, async (_req, res) => {
    try {
      res.json({ students: await getAllStudentsSummary(200) });
    } catch (error) {
      sendRouteError(res, error, 'Failed to load students');
    }
  });

  app.get('/api/admin/analytics', requireAdmin, async (_req, res) => {
    try {
      const [profiles, roles, resources, recentLogs, userCount] = await Promise.all([
        getAllHydratedProfiles(250),
        getAllJobRoles(),
        getAllLearningResources(),
        getAdminRecentActivities(15),
        getRegisteredUserCount(),
      ]);

      const roleHits = new Map<string, number>();
      const eduCounts = new Map<string, number>();
      const skillFreq = new Map<string, number>();

      for (const p of profiles) {
        const eduKey = p.education || 'Unspecified';
        eduCounts.set(eduKey, (eduCounts.get(eduKey) || 0) + 1);
        for (const sk of p.skills.slice(0, 5)) {
          skillFreq.set(sk.canonical, (skillFreq.get(sk.canonical) || 0) + 1);
        }
        const topRec = recommendCareers(p, roles)[0];
        if (topRec) {
          roleHits.set(topRec.jobTitle, (roleHits.get(topRec.jobTitle) || 0) + 1);
        }
      }

      res.json({
        totals: {
          totalStudents: profiles.length,
          registeredUsers: userCount,
          jobRoles: roles.length,
          learningResources: resources.length,
        },
        topRecommendedCareers: Array.from(roleHits.entries())
          .map(([jobTitle, count]) => ({ jobTitle, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
        educationDistribution: Array.from(eduCounts.entries())
          .map(([education, count]) => ({ education, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 8),
        topSkillsInCohort: Array.from(skillFreq.entries())
          .map(([skill, count]) => ({ skill, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 10),
        recentActivity: recentLogs,
      });
    } catch (error) {
      sendRouteError(res, error, 'Failed to load admin analytics');
    }
  });

  app.post('/api/admin/jobs', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Partial<JobRole>;
      const jobTitle = String(body.jobTitle || '').trim();
      const description = String(body.description || '').trim();
      if (!jobTitle || !description) {
        res.status(400).json({ error: 'Job title and description are required.' });
        return;
      }
      const roleId = String(body.roleId || `ROLE-${String(Date.now()).slice(-4)}`).trim();
      const saved = await upsertJobRole({
        roleId,
        jobTitle,
        description,
        requiredSkills: Array.isArray(body.requiredSkills)
          ? body.requiredSkills.map(String).filter(Boolean)
          : [],
        preferredSkills: Array.isArray(body.preferredSkills)
          ? body.preferredSkills.map(String).filter(Boolean)
          : [],
        educationRequirements: Array.isArray(body.educationRequirements)
          ? body.educationRequirements.map(String).filter(Boolean)
          : ['Any Engineering'],
        experienceLevel: String(body.experienceLevel || 'Entry-to-Mid'),
      });
      await logActivity(req.user!.id, 'Admin Updated Job Role', `${saved.roleId}: ${saved.jobTitle}`);
      res.json({ role: saved });
    } catch (error) {
      sendRouteError(res, error, 'Failed to save job role');
    }
  });

  app.delete('/api/admin/jobs/:roleId', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const roleId = String(req.params.roleId || '');
      const deleted = await deleteJobRole(roleId);
      if (!deleted) {
        res.status(404).json({ error: 'Job role not found.' });
        return;
      }
      await logActivity(req.user!.id, 'Admin Deleted Job Role', roleId);
      res.json({ ok: true });
    } catch (error) {
      sendRouteError(res, error, 'Failed to delete job role');
    }
  });

  app.post('/api/admin/resources', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const body = req.body as Partial<LearningResource>;
      const skill = String(body.skill || '').trim();
      const resourceName = String(body.resourceName || '').trim();
      const resourceUrl = String(body.resourceUrl || '').trim();

      if (!skill || !resourceName || !isValidHttpUrl(resourceUrl)) {
        res
          .status(400)
          .json({ error: 'Skill, resource name, and a valid https:// or http:// URL are required.' });
        return;
      }

      const resourceId = String(body.resourceId || `RES-${String(Date.now()).slice(-4)}`).trim();
      const saved = await upsertLearningResource({
        resourceId,
        skill,
        resourceName,
        description: String(body.description || '').trim(),
        difficultyLevel: String(body.difficultyLevel || 'Beginner'),
        resourceType: String(body.resourceType || 'Course'),
        duration: String(body.duration || '3 weeks'),
        resourceUrl,
      });
      await logActivity(
        req.user!.id,
        'Admin Updated Resource',
        `${saved.resourceId}: ${saved.resourceName}`
      );
      res.json({ resource: saved });
    } catch (error) {
      sendRouteError(res, error, 'Failed to save learning resource');
    }
  });

  app.delete('/api/admin/resources/:resourceId', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const resourceId = String(req.params.resourceId || '');
      const deleted = await deleteLearningResource(resourceId);
      if (!deleted) {
        res.status(404).json({ error: 'Learning resource not found.' });
        return;
      }
      await logActivity(req.user!.id, 'Admin Deleted Resource', resourceId);
      res.json({ ok: true });
    } catch (error) {
      sendRouteError(res, error, 'Failed to delete learning resource');
    }
  });

  app.post('/api/admin/upload-csv', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const datasetType = String(req.body?.datasetType || '');
      const csvContent = String(req.body?.csvContent || '');
      if (!csvContent || csvContent.length > 2 * 1024 * 1024) {
        res.status(400).json({ error: 'Provide valid CSV content under 2 MB.' });
        return;
      }
      const rows = parseCsv(csvContent);
      if (rows.length === 0) {
        res.status(400).json({ error: 'No valid rows detected in CSV.' });
        return;
      }

      let imported = 0;
      if (datasetType === 'job_roles') {
        for (const r of rows) {
          if (!r.role_id || !r.job_title) continue;
          await upsertJobRole({
            roleId: r.role_id,
            jobTitle: r.job_title,
            description: r.description || '',
            requiredSkills: (r.required_skills || '')
              .split(';')
              .map((s) => s.trim())
              .filter(Boolean),
            preferredSkills: (r.preferred_skills || '')
              .split(';')
              .map((s) => s.trim())
              .filter(Boolean),
            educationRequirements: (r.education_requirements || '')
              .split(';')
              .map((s) => s.trim())
              .filter(Boolean),
            experienceLevel: r.experience_level || 'Entry-Level',
          });
          imported++;
        }
      } else if (datasetType === 'learning_resources') {
        for (const r of rows) {
          if (!r.resource_id || !r.skill || !r.resource_name || !isValidHttpUrl(r.resource_url || ''))
            continue;
          await upsertLearningResource({
            resourceId: r.resource_id,
            skill: r.skill,
            resourceName: r.resource_name,
            description: r.description || '',
            difficultyLevel: r.difficulty_level || 'Beginner',
            resourceType: r.resource_type || 'Course',
            duration: r.duration || '2 weeks',
            resourceUrl: r.resource_url,
          });
          imported++;
        }
      } else {
        res.status(400).json({ error: 'datasetType must be "job_roles" or "learning_resources".' });
        return;
      }

      await logActivity(
        req.user!.id,
        'CSV Dataset Imported',
        `Imported ${imported} row(s) into ${datasetType}.`
      );
      res.json({ imported, datasetType });
    } catch (error) {
      sendRouteError(res, error, 'Failed to import CSV dataset');
    }
  });

  // ======================================================
  // Vite Dev Middleware / Production Static Assets
  // ======================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerIQ server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareerIQ server:', err);
  process.exit(1);
});
