import fs from 'node:fs';
import path from 'node:path';
import { and, asc, count, desc, eq, ilike } from 'drizzle-orm';
import { db } from '../../src/db/index.ts';
import {
  activityLogs,
  careerRecommendations,
  certifications,
  jobRoles,
  learningProgress,
  learningResources,
  projects,
  skills,
  studentProfiles,
  users,
} from '../../src/db/schema.ts';
import type {
  JobRole,
  LearningResource,
  ProficiencyLevel,
  StudentProfile,
  StudentProject,
  StudentSkill,
} from '../types.ts';

const DATASETS_DIR = path.resolve(process.cwd(), 'datasets');
const INITIAL_ADMIN_EMAIL = 'priyanshupanda142@gmail.com';

let seedPromise: Promise<void> | null = null;
let seededCompleted = false;

/**
 * RFC-4180 compliant CSV parser handling quoted fields and escaped quotes.
 */
export function parseCsv(content: string): Record<string, string>[] {
  const rows: string[][] = [];
  let current: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      current.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      current.push(field.trim());
      rows.push(current);
      current = [];
      field = '';
      i++;
    } else if (ch === '\n') {
      current.push(field.trim());
      rows.push(current);
      current = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || current.length > 0) {
    current.push(field.trim());
    rows.push(current);
  }

  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.replace(/^\uFEFF/, '').trim());
  const records: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const row = rows[r];
    if (row.every((cell) => cell === '')) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      obj[headers[c]] = row[c] ?? '';
    }
    records.push(obj);
  }
  return records;
}

function parseSemicolonList(val: string): string[] {
  if (!val) return [];
  return val
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Lazily seeds Cloud SQL PostgreSQL from /datasets/*.csv on first request
 * (never invoked eagerly at module load or server startup).
 */
export async function ensureDatasetsSeeded(): Promise<void> {
  if (seededCompleted) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const jobCsvPath = path.join(DATASETS_DIR, 'job_roles.csv');
      if (fs.existsSync(jobCsvPath)) {
        const [{ value: roleCount }] = await db.select({ value: count() }).from(jobRoles);
        const records = parseCsv(fs.readFileSync(jobCsvPath, 'utf-8'));
        if (records.length > 0 && roleCount < records.length) {
          await db
            .insert(jobRoles)
            .values(
              records.map((r) => ({
                roleId: r.role_id,
                jobTitle: r.job_title,
                description: r.description,
                requiredSkillsJson: JSON.stringify(parseSemicolonList(r.required_skills)),
                preferredSkillsJson: JSON.stringify(parseSemicolonList(r.preferred_skills)),
                educationRequirementsJson: JSON.stringify(
                  parseSemicolonList(r.education_requirements)
                ),
                experienceLevel: r.experience_level || 'Entry-Level',
              }))
            )
            .onConflictDoNothing();
        }
      }

      const resCsvPath = path.join(DATASETS_DIR, 'learning_resources.csv');
      if (fs.existsSync(resCsvPath)) {
        const [{ value: resCount }] = await db.select({ value: count() }).from(learningResources);
        const records = parseCsv(fs.readFileSync(resCsvPath, 'utf-8'));
        if (records.length > 0 && resCount < records.length) {
          await db
            .insert(learningResources)
            .values(
              records.map((r) => ({
                resourceId: r.resource_id,
                skill: r.skill,
                resourceName: r.resource_name,
                description: r.description,
                difficultyLevel: r.difficulty_level || 'Beginner',
                resourceType: r.resource_type || 'Course',
                duration: r.duration || '2 weeks',
                resourceUrl: r.resource_url,
              }))
            )
            .onConflictDoNothing();
        }
      }

      const [{ value: profileCount }] = await db.select({ value: count() }).from(studentProfiles);
      if (profileCount === 0) {
        const studentCsvPath = path.join(DATASETS_DIR, 'student_profiles.csv');
        if (fs.existsSync(studentCsvPath)) {
          const records = parseCsv(fs.readFileSync(studentCsvPath, 'utf-8'));
          const colleges = [
            'National Institute of Technology',
            'Indian Institute of Information Technology',
            'Vellore Institute of Technology',
            'Delhi Technological University',
            'Pune Institute of Computer Technology',
            'SRM Institute of Science & Technology',
          ];
          const softSkillNames = new Set([
            'Communication',
            'Agile',
            'Stakeholder Management',
            'Troubleshooting',
          ]);

          const profileBatch: Array<typeof studentProfiles.$inferInsert> = [];
          const skillBatch: Array<typeof skills.$inferInsert> = [];
          const projectBatch: Array<typeof projects.$inferInsert> = [];
          const certBatch: Array<typeof certifications.$inferInsert> = [];

          records.forEach((r, idx) => {
            const studentId = r.student_id || `STU-${String(idx + 1).padStart(3, '0')}`;
            const emailSlug = (r.name || studentId).toLowerCase().replace(/[^a-z0-9]+/g, '.');
            const email = `${emailSlug}@careeriq.edu`;
            const college = colleges[idx % colleges.length];
            const gradYear = 2025 + (idx % 4);
            const skillsList = parseSemicolonList(r.skills);
            const profMap = new Map<string, ProficiencyLevel>();
            for (const item of parseSemicolonList(r.proficiency_levels)) {
              const [sk, lvl] = item.split(':').map((x) => x.trim());
              if (sk && (lvl === 'Beginner' || lvl === 'Intermediate' || lvl === 'Advanced')) {
                profMap.set(sk.toLowerCase(), lvl);
              }
            }

            const softSkills = skillsList.filter((s) => softSkillNames.has(s));
            const internships =
              r.experience && r.experience.toLowerCase() !== 'none' ? [r.experience] : [];
            const interests = parseSemicolonList(r.interests);
            const projList = parseSemicolonList(r.projects);
            const certList = parseSemicolonList(r.certifications);
            const rawBio = `${r.education} student interested in ${
              interests.join(', ') || 'technology'
            }. Skills: ${skillsList.join(', ') || 'exploring'}.`;

            profileBatch.push({
              id: studentId,
              userId: null,
              name: r.name,
              email,
              education: r.education,
              college,
              graduationYear: gradYear,
              softSkillsJson: JSON.stringify(softSkills),
              internshipsJson: JSON.stringify(internships),
              experience: r.experience || 'None',
              interestsJson: JSON.stringify(interests),
              rawBio,
              isDatasetSeed: true,
            });

            for (const sk of skillsList) {
              skillBatch.push({
                profileId: studentId,
                name: sk,
                canonical: sk,
                category: softSkillNames.has(sk) ? 'Soft Skill' : 'Technical',
                proficiency: profMap.get(sk.toLowerCase()) || 'Intermediate',
                evidence: 'Listed on student profile',
              });
            }

            for (const proj of projList) {
              const techMatch = proj.match(/\(([^)]+)\)/);
              const techs = techMatch
                ? techMatch[1]
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                : [];
              projectBatch.push({
                profileId: studentId,
                title: proj.replace(/\s*\([^)]*\)/, '').trim(),
                description: proj,
                technologiesJson: JSON.stringify(techs),
                projectType: 'Academic',
              });
            }

            for (const cert of certList) {
              certBatch.push({
                profileId: studentId,
                title: cert,
              });
            }
          });

          if (profileBatch.length > 0) {
            await db.insert(studentProfiles).values(profileBatch).onConflictDoNothing();
          }
          if (skillBatch.length > 0) {
            await db.insert(skills).values(skillBatch);
          }
          if (projectBatch.length > 0) {
            await db.insert(projects).values(projectBatch);
          }
          if (certBatch.length > 0) {
            await db.insert(certifications).values(certBatch);
          }
        }
      }

      seededCompleted = true;
    } catch (error) {
      seedPromise = null;
      console.error('Cloud SQL lazy seeding failed:', error);
      throw new Error('Database initialization failed. Please try again later.', { cause: error });
    }
  })();

  return seedPromise;
}

export async function getOrCreateFirebaseUser(
  uid: string,
  email: string,
  name: string
): Promise<{ id: number; uid: string; email: string; name: string; role: 'student' | 'admin' }> {
  try {
    await ensureDatasetsSeeded();
    const normalizedEmail = email.trim().toLowerCase();
    const isInitialAdmin = normalizedEmail === INITIAL_ADMIN_EMAIL.toLowerCase();

    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    const resolvedRole =
      existing[0]?.role === 'admin' || isInitialAdmin ? 'admin' : 'student';

    const [row] = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        name: name.trim() || normalizedEmail.split('@')[0],
        role: resolvedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          name: name.trim() || normalizedEmail.split('@')[0],
          role: resolvedRole,
        },
      })
      .returning();

    return {
      id: row.id,
      uid: row.uid,
      email: row.email,
      name: row.name,
      role: row.role === 'admin' ? 'admin' : 'student',
    };
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAllJobRoles(): Promise<JobRole[]> {
  try {
    await ensureDatasetsSeeded();
    const rows = await db.select().from(jobRoles).orderBy(asc(jobRoles.roleId));
    return rows.map((row) => ({
      roleId: row.roleId,
      jobTitle: row.jobTitle,
      description: row.description,
      requiredSkills: JSON.parse(row.requiredSkillsJson || '[]'),
      preferredSkills: JSON.parse(row.preferredSkillsJson || '[]'),
      educationRequirements: JSON.parse(row.educationRequirementsJson || '[]'),
      experienceLevel: row.experienceLevel,
    }));
  } catch (error) {
    console.error('Failed to query job_roles:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getJobRoleById(roleId: string): Promise<JobRole | null> {
  try {
    await ensureDatasetsSeeded();
    const [row] = await db.select().from(jobRoles).where(eq(jobRoles.roleId, roleId)).limit(1);
    if (!row) return null;
    return {
      roleId: row.roleId,
      jobTitle: row.jobTitle,
      description: row.description,
      requiredSkills: JSON.parse(row.requiredSkillsJson || '[]'),
      preferredSkills: JSON.parse(row.preferredSkillsJson || '[]'),
      educationRequirements: JSON.parse(row.educationRequirementsJson || '[]'),
      experienceLevel: row.experienceLevel,
    };
  } catch (error) {
    console.error('Failed to query job_role by id:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertJobRole(role: JobRole): Promise<JobRole> {
  try {
    await ensureDatasetsSeeded();
    await db
      .insert(jobRoles)
      .values({
        roleId: role.roleId,
        jobTitle: role.jobTitle,
        description: role.description,
        requiredSkillsJson: JSON.stringify(role.requiredSkills),
        preferredSkillsJson: JSON.stringify(role.preferredSkills),
        educationRequirementsJson: JSON.stringify(role.educationRequirements),
        experienceLevel: role.experienceLevel,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: jobRoles.roleId,
        set: {
          jobTitle: role.jobTitle,
          description: role.description,
          requiredSkillsJson: JSON.stringify(role.requiredSkills),
          preferredSkillsJson: JSON.stringify(role.preferredSkills),
          educationRequirementsJson: JSON.stringify(role.educationRequirements),
          experienceLevel: role.experienceLevel,
          updatedAt: new Date(),
        },
      });
    return role;
  } catch (error) {
    console.error('Failed to upsert job_role:', error);
    throw new Error('Database write failed. Please try again later.', { cause: error });
  }
}

export async function deleteJobRole(roleId: string): Promise<boolean> {
  try {
    await ensureDatasetsSeeded();
    const deleted = await db
      .delete(jobRoles)
      .where(eq(jobRoles.roleId, roleId))
      .returning({ roleId: jobRoles.roleId });
    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete job_role:', error);
    throw new Error('Database delete failed. Please try again later.', { cause: error });
  }
}

export async function getAllLearningResources(): Promise<LearningResource[]> {
  try {
    await ensureDatasetsSeeded();
    const rows = await db
      .select()
      .from(learningResources)
      .orderBy(asc(learningResources.resourceId));
    return rows.map((row) => ({
      resourceId: row.resourceId,
      skill: row.skill,
      resourceName: row.resourceName,
      description: row.description,
      difficultyLevel: row.difficultyLevel,
      resourceType: row.resourceType,
      duration: row.duration,
      resourceUrl: row.resourceUrl,
    }));
  } catch (error) {
    console.error('Failed to query learning_resources:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getResourcesBySkill(skill: string): Promise<LearningResource[]> {
  try {
    await ensureDatasetsSeeded();
    const rows = await db
      .select()
      .from(learningResources)
      .where(ilike(learningResources.skill, skill))
      .orderBy(asc(learningResources.resourceId));
    return rows.map((row) => ({
      resourceId: row.resourceId,
      skill: row.skill,
      resourceName: row.resourceName,
      description: row.description,
      difficultyLevel: row.difficultyLevel,
      resourceType: row.resourceType,
      duration: row.duration,
      resourceUrl: row.resourceUrl,
    }));
  } catch (error) {
    console.error('Failed to query resources by skill:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function upsertLearningResource(res: LearningResource): Promise<LearningResource> {
  try {
    await ensureDatasetsSeeded();
    await db
      .insert(learningResources)
      .values({
        resourceId: res.resourceId,
        skill: res.skill,
        resourceName: res.resourceName,
        description: res.description,
        difficultyLevel: res.difficultyLevel,
        resourceType: res.resourceType,
        duration: res.duration,
        resourceUrl: res.resourceUrl,
      })
      .onConflictDoUpdate({
        target: learningResources.resourceId,
        set: {
          skill: res.skill,
          resourceName: res.resourceName,
          description: res.description,
          difficultyLevel: res.difficultyLevel,
          resourceType: res.resourceType,
          duration: res.duration,
          resourceUrl: res.resourceUrl,
        },
      });
    return res;
  } catch (error) {
    console.error('Failed to upsert learning_resource:', error);
    throw new Error('Database write failed. Please try again later.', { cause: error });
  }
}

export async function deleteLearningResource(resourceId: string): Promise<boolean> {
  try {
    await ensureDatasetsSeeded();
    const deleted = await db
      .delete(learningResources)
      .where(eq(learningResources.resourceId, resourceId))
      .returning({ resourceId: learningResources.resourceId });
    return deleted.length > 0;
  } catch (error) {
    console.error('Failed to delete learning_resource:', error);
    throw new Error('Database delete failed. Please try again later.', { cause: error });
  }
}

async function hydrateProfileRow(
  row: typeof studentProfiles.$inferSelect
): Promise<StudentProfile> {
  const [skillRows, projectRows, certRows] = await Promise.all([
    db.select().from(skills).where(eq(skills.profileId, row.id)),
    db.select().from(projects).where(eq(projects.profileId, row.id)),
    db.select().from(certifications).where(eq(certifications.profileId, row.id)),
  ]);

  const mappedSkills: StudentSkill[] = skillRows.map((s) => ({
    name: s.name,
    canonical: s.canonical,
    category: s.category,
    proficiency: (s.proficiency as ProficiencyLevel) || 'Intermediate',
    evidence: s.evidence || undefined,
  }));

  const mappedProjects: StudentProject[] = projectRows.map((p) => ({
    title: p.title,
    description: p.description,
    technologies: JSON.parse(p.technologiesJson || '[]'),
    type: (p.projectType as StudentProject['type']) || 'Academic',
  }));

  return {
    id: row.id,
    userId: row.userId ?? undefined,
    name: row.name,
    email: row.email,
    education: row.education,
    college: row.college,
    graduationYear: row.graduationYear,
    skills: mappedSkills,
    softSkills: JSON.parse(row.softSkillsJson || '[]'),
    projects: mappedProjects,
    certifications: certRows.map((c) => c.title),
    internships: JSON.parse(row.internshipsJson || '[]'),
    experience: row.experience,
    interests: JSON.parse(row.interestsJson || '[]'),
    rawBio: row.rawBio,
    updatedAt: row.updatedAt ? row.updatedAt.toISOString() : '',
  };
}

export async function getProfileByUserId(userId: number): Promise<StudentProfile | null> {
  try {
    await ensureDatasetsSeeded();
    const [row] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    if (!row) return null;
    return hydrateProfileRow(row);
  } catch (error) {
    console.error('Failed to query profile by userId:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getProfileById(profileId: string): Promise<StudentProfile | null> {
  try {
    await ensureDatasetsSeeded();
    const [row] = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.id, profileId))
      .limit(1);
    if (!row) return null;
    return hydrateProfileRow(row);
  } catch (error) {
    console.error('Failed to query profile by id:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function saveStudentProfile(
  userId: number,
  profile: StudentProfile
): Promise<StudentProfile> {
  try {
    await ensureDatasetsSeeded();
    const existing = await db
      .select({ id: studentProfiles.id })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);

    const profileId = existing[0]?.id || profile.id || `USR-${userId}`;

    await db
      .insert(studentProfiles)
      .values({
        id: profileId,
        userId,
        name: profile.name,
        email: profile.email,
        education: profile.education,
        college: profile.college,
        graduationYear: profile.graduationYear || 2026,
        softSkillsJson: JSON.stringify(profile.softSkills || []),
        internshipsJson: JSON.stringify(profile.internships || []),
        experience: profile.experience || '',
        interestsJson: JSON.stringify(profile.interests || []),
        rawBio: profile.rawBio || '',
        isDatasetSeed: false,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: studentProfiles.id,
        set: {
          name: profile.name,
          email: profile.email,
          education: profile.education,
          college: profile.college,
          graduationYear: profile.graduationYear || 2026,
          softSkillsJson: JSON.stringify(profile.softSkills || []),
          internshipsJson: JSON.stringify(profile.internships || []),
          experience: profile.experience || '',
          interestsJson: JSON.stringify(profile.interests || []),
          rawBio: profile.rawBio || '',
          updatedAt: new Date(),
        },
      });

    await db.delete(skills).where(eq(skills.profileId, profileId));
    if ((profile.skills || []).length > 0) {
      await db.insert(skills).values(
        profile.skills.map((s) => ({
          profileId,
          name: s.name,
          canonical: s.canonical || s.name,
          category: s.category || 'Technical',
          proficiency: s.proficiency || 'Intermediate',
          evidence: s.evidence || '',
        }))
      );
    }

    await db.delete(projects).where(eq(projects.profileId, profileId));
    if ((profile.projects || []).length > 0) {
      await db.insert(projects).values(
        profile.projects.map((p) => ({
          profileId,
          title: p.title,
          description: p.description || '',
          technologiesJson: JSON.stringify(p.technologies || []),
          projectType: p.type || 'Academic',
        }))
      );
    }

    await db.delete(certifications).where(eq(certifications.profileId, profileId));
    const cleanCerts = (profile.certifications || []).map((c) => c.trim()).filter(Boolean);
    if (cleanCerts.length > 0) {
      await db.insert(certifications).values(
        cleanCerts.map((title) => ({
          profileId,
          title,
        }))
      );
    }

    return (await getProfileById(profileId))!;
  } catch (error) {
    console.error('Failed to save student profile:', error);
    throw new Error('Database write failed. Please try again later.', { cause: error });
  }
}

export async function logActivity(
  userId: number | null,
  action: string,
  details: string
): Promise<void> {
  try {
    await db.insert(activityLogs).values({
      userId,
      action,
      details,
    });
  } catch (error) {
    console.error('Failed to insert activity log:', error);
  }
}

export async function getRecentActivities(
  userId: number,
  limit = 8
): Promise<Array<{ id: number; action: string; details: string; createdAt: string }>> {
  try {
    const rows = await db
      .select()
      .from(activityLogs)
      .where(eq(activityLogs.userId, userId))
      .orderBy(desc(activityLogs.id))
      .limit(limit);
    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      details: r.details,
      createdAt: r.createdAt ? r.createdAt.toISOString() : '',
    }));
  } catch (error) {
    console.error('Failed to query recent activities:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAdminRecentActivities(
  limit = 15
): Promise<Array<{ id: number; action: string; details: string; createdAt: string }>> {
  try {
    const rows = await db
      .select()
      .from(activityLogs)
      .orderBy(desc(activityLogs.id))
      .limit(limit);
    return rows.map((r) => ({
      id: r.id,
      action: r.action,
      details: r.details,
      createdAt: r.createdAt ? r.createdAt.toISOString() : '',
    }));
  } catch (error) {
    console.error('Failed to query admin activities:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getRegisteredUserCount(): Promise<number> {
  try {
    const [{ value }] = await db.select({ value: count() }).from(users);
    return value;
  } catch (error) {
    console.error('Failed to count users:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getLearningProgress(
  profileId: string,
  roleId: string
): Promise<Record<string, boolean>> {
  try {
    const rows = await db
      .select({
        resourceId: learningProgress.resourceId,
        completed: learningProgress.completed,
      })
      .from(learningProgress)
      .where(
        and(eq(learningProgress.profileId, profileId), eq(learningProgress.roleId, roleId))
      );

    const map: Record<string, boolean> = {};
    for (const r of rows) {
      map[r.resourceId] = r.completed;
    }
    return map;
  } catch (error) {
    console.error('Failed to query learning_progress:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function setLearningProgress(
  profileId: string,
  roleId: string,
  resourceId: string,
  skill: string,
  completed: boolean
): Promise<void> {
  try {
    await db
      .insert(learningProgress)
      .values({
        profileId,
        roleId,
        resourceId,
        skill,
        completed,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          learningProgress.profileId,
          learningProgress.roleId,
          learningProgress.resourceId,
        ],
        set: {
          completed,
          updatedAt: new Date(),
        },
      });
  } catch (error) {
    console.error('Failed to update learning_progress:', error);
    throw new Error('Database write failed. Please try again later.', { cause: error });
  }
}

export async function saveRecommendationsSnapshot(
  profileId: string,
  recs: Array<{ roleId: string; matchPercentage: number; readinessScore: number; explanation: string }>
): Promise<void> {
  try {
    await db
      .delete(careerRecommendations)
      .where(eq(careerRecommendations.profileId, profileId));
    const top5 = recs.slice(0, 5);
    if (top5.length > 0) {
      await db.insert(careerRecommendations).values(
        top5.map((rec) => ({
          profileId,
          roleId: rec.roleId,
          matchPercentage: rec.matchPercentage,
          readinessScore: rec.readinessScore,
          explanation: rec.explanation,
        }))
      );
    }
  } catch (error) {
    console.error('Failed to snapshot recommendations:', error);
  }
}

export async function getAllStudentsSummary(limit = 150): Promise<
  Array<{
    id: string;
    name: string;
    email: string;
    education: string;
    college: string;
    graduationYear: number;
    skillCount: number;
    topSkills: string[];
    interests: string[];
    isDatasetSeed: boolean;
  }>
> {
  try {
    await ensureDatasetsSeeded();
    const profileRows = await db
      .select()
      .from(studentProfiles)
      .orderBy(asc(studentProfiles.isDatasetSeed), asc(studentProfiles.id))
      .limit(limit);

    const allSkills = await db
      .select({ profileId: skills.profileId, canonical: skills.canonical })
      .from(skills);

    const skillsByProfile = new Map<string, string[]>();
    for (const s of allSkills) {
      if (!skillsByProfile.has(s.profileId)) skillsByProfile.set(s.profileId, []);
      skillsByProfile.get(s.profileId)!.push(s.canonical);
    }

    return profileRows.map((row) => {
      const sk = skillsByProfile.get(row.id) || [];
      return {
        id: row.id,
        name: row.name,
        email: row.email,
        education: row.education,
        college: row.college,
        graduationYear: row.graduationYear,
        skillCount: sk.length,
        topSkills: sk.slice(0, 5),
        interests: JSON.parse(row.interestsJson || '[]'),
        isDatasetSeed: row.isDatasetSeed,
      };
    });
  } catch (error) {
    console.error('Failed to query students summary:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}

export async function getAllHydratedProfiles(limit = 150): Promise<StudentProfile[]> {
  try {
    await ensureDatasetsSeeded();
    const [profileRows, allSkills, allProjects, allCerts] = await Promise.all([
      db
        .select()
        .from(studentProfiles)
        .orderBy(asc(studentProfiles.isDatasetSeed), asc(studentProfiles.id))
        .limit(limit),
      db.select().from(skills),
      db.select().from(projects),
      db.select().from(certifications),
    ]);

    const skillsMap = new Map<string, StudentSkill[]>();
    for (const s of allSkills) {
      if (!skillsMap.has(s.profileId)) skillsMap.set(s.profileId, []);
      skillsMap.get(s.profileId)!.push({
        name: s.name,
        canonical: s.canonical,
        category: s.category,
        proficiency: (s.proficiency as ProficiencyLevel) || 'Intermediate',
        evidence: s.evidence || undefined,
      });
    }

    const projectsMap = new Map<string, StudentProject[]>();
    for (const p of allProjects) {
      if (!projectsMap.has(p.profileId)) projectsMap.set(p.profileId, []);
      projectsMap.get(p.profileId)!.push({
        title: p.title,
        description: p.description,
        technologies: JSON.parse(p.technologiesJson || '[]'),
        type: (p.projectType as StudentProject['type']) || 'Academic',
      });
    }

    const certsMap = new Map<string, string[]>();
    for (const c of allCerts) {
      if (!certsMap.has(c.profileId)) certsMap.set(c.profileId, []);
      certsMap.get(c.profileId)!.push(c.title);
    }

    return profileRows.map((row) => ({
      id: row.id,
      userId: row.userId ?? undefined,
      name: row.name,
      email: row.email,
      education: row.education,
      college: row.college,
      graduationYear: row.graduationYear,
      skills: skillsMap.get(row.id) || [],
      softSkills: JSON.parse(row.softSkillsJson || '[]'),
      projects: projectsMap.get(row.id) || [],
      certifications: certsMap.get(row.id) || [],
      internships: JSON.parse(row.internshipsJson || '[]'),
      experience: row.experience,
      interests: JSON.parse(row.interestsJson || '[]'),
      rawBio: row.rawBio,
      updatedAt: row.updatedAt ? row.updatedAt.toISOString() : '',
    }));
  } catch (error) {
    console.error('Failed to hydrate all student profiles:', error);
    throw new Error('Database query failed. Please try again later.', { cause: error });
  }
}
