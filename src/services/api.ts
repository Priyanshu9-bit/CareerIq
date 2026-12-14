import type {
  ActivityItem,
  AuthUser,
  CareerRecommendation,
  JobRole,
  LearningResource,
  ProficiencyLevel,
  RoadmapResponse,
  ScoringWeights,
  SimulationResult,
  SkillGapItem,
  StudentProfile,
} from '../types';
import { auth } from '../lib/firebase';

async function request<T>(
  path: string,
  options: RequestInit = {},
  requireToken = false
): Promise<T> {
  await auth.authStateReady();
  const currentUser = auth.currentUser;

  if (requireToken && !currentUser) {
    throw new Error('Please sign in with Google to continue.');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (currentUser) {
    const idToken = await currentUser.getIdToken();
    headers.Authorization = `Bearer ${idToken}`;
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  // Authenticated Session (Firebase Auth + PostgreSQL Profile)
  getMe: () => request<{ user: AuthUser; profile: StudentProfile }>('/api/auth/me', {}, true),

  // Profile
  getProfile: () =>
    request<{ profile: StudentProfile; completion: number; activities: ActivityItem[] }>(
      '/api/profile',
      {},
      true
    ),

  saveProfile: (profile: Partial<StudentProfile>) =>
    request<{
      profile: StudentProfile;
      completion: number;
      topRecommendations: CareerRecommendation[];
    }>(
      '/api/profile',
      {
        method: 'PUT',
        body: JSON.stringify(profile),
      },
      true
    ),

  getSamples: () =>
    request<{
      samples: Array<{
        id: string;
        name: string;
        education: string;
        skillCount: number;
        topSkills: string[];
        interests: string[];
      }>;
    }>('/api/profile/samples'),

  loadSampleProfile: (sampleId: string) =>
    request<{
      profile: StudentProfile;
      completion: number;
      topRecommendations: CareerRecommendation[];
    }>(
      '/api/profile/load-sample',
      {
        method: 'POST',
        body: JSON.stringify({ sampleId }),
      },
      true
    ),

  // AI Engines
  extractSkills: (payload: { text?: string; pdfBase64?: string; fileName?: string }) =>
    request<{
      source: string;
      extractedTextPreview: string;
      extracted: {
        education: string;
        college: string;
        graduationYear: number | null;
        skills: StudentProfile['skills'];
        softSkills: string[];
        projects: StudentProfile['projects'];
        certifications: string[];
        experience: string;
        interests: string[];
        extractionNotes: string[];
      };
    }>('/api/ai/extract-skills', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  analyzeCareer: (profile: StudentProfile, weights?: ScoringWeights) =>
    request<{
      weights: ScoringWeights;
      profileCompletion: number;
      topFive: CareerRecommendation[];
      allRecommendations: CareerRecommendation[];
    }>('/api/ai/analyze-career', {
      method: 'POST',
      body: JSON.stringify({ profile, weights }),
    }),

  getSkillGap: (profile: StudentProfile, roleId: string) =>
    request<{
      role: JobRole;
      skillGaps: SkillGapItem[];
      readinessScore: number;
      demonstratedCount: number;
      improvementCount: number;
      insufficientInfoCount: number;
      epistemicNotice: string;
    }>('/api/ai/skill-gap', {
      method: 'POST',
      body: JSON.stringify({ profile, roleId }),
    }),

  getLearningRoadmap: (profile: StudentProfile, roleId: string) =>
    request<RoadmapResponse>('/api/ai/learning-roadmap', {
      method: 'POST',
      body: JSON.stringify({ profile, roleId }),
    }),

  updateRoadmapProgress: (payload: {
    roleId: string;
    resourceId: string;
    skill: string;
    completed: boolean;
  }) =>
    request<{ ok: boolean; progress: Record<string, boolean> }>(
      '/api/ai/learning-roadmap/progress',
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      true
    ),

  simulateCareer: (payload: {
    profile: StudentProfile;
    targetRoleId: string;
    addedSkills: Array<{ skill: string; proficiency: ProficiencyLevel }>;
    weights?: ScoringWeights;
  }) =>
    request<SimulationResult>('/api/ai/career-simulation', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Careers, Resources & Taxonomy
  getCareers: () => request<{ roles: JobRole[] }>('/api/careers'),

  compareCareers: (profile: StudentProfile, roleIds: string[]) =>
    request<{
      compared: Array<{
        role: JobRole;
        recommendation: CareerRecommendation;
        learningDifficulty: string;
        estimatedRoadmapWeeks: number;
        roadmapPreview: RoadmapResponse['steps'];
      }>;
    }>('/api/careers/compare', {
      method: 'POST',
      body: JSON.stringify({ profile, roleIds }),
    }),

  getResources: () => request<{ resources: LearningResource[] }>('/api/resources'),

  getTaxonomy: () =>
    request<{ skills: Array<{ canonical: string; category: string; prerequisites: string[] }> }>(
      '/api/taxonomy'
    ),

  // AI Career Assistant
  chat: (payload: {
    message: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
    profile: StudentProfile;
  }) =>
    request<{
      reply: string;
      source: 'gemini' | 'local-engine';
      referencedRoles: string[];
      suggestedQuestions: string[];
    }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Admin
  adminGetStudents: () =>
    request<{
      students: Array<{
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
      }>;
    }>('/api/admin/students', {}, true),

  adminGetAnalytics: () =>
    request<{
      totals: {
        totalStudents: number;
        registeredUsers: number;
        jobRoles: number;
        learningResources: number;
      };
      topRecommendedCareers: Array<{ jobTitle: string; count: number }>;
      educationDistribution: Array<{ education: string; count: number }>;
      topSkillsInCohort: Array<{ skill: string; count: number }>;
      recentActivity: ActivityItem[];
    }>('/api/admin/analytics', {}, true),

  adminSaveJobRole: (role: JobRole) =>
    request<{ role: JobRole }>(
      '/api/admin/jobs',
      {
        method: 'POST',
        body: JSON.stringify(role),
      },
      true
    ),

  adminDeleteJobRole: (roleId: string) =>
    request<{ ok: boolean }>(
      `/api/admin/jobs/${encodeURIComponent(roleId)}`,
      {
        method: 'DELETE',
      },
      true
    ),

  adminSaveResource: (resource: LearningResource) =>
    request<{ resource: LearningResource }>(
      '/api/admin/resources',
      {
        method: 'POST',
        body: JSON.stringify(resource),
      },
      true
    ),

  adminDeleteResource: (resourceId: string) =>
    request<{ ok: boolean }>(
      `/api/admin/resources/${encodeURIComponent(resourceId)}`,
      {
        method: 'DELETE',
      },
      true
    ),

  adminUploadCsv: (datasetType: 'job_roles' | 'learning_resources', csvContent: string) =>
    request<{ imported: number; datasetType: string }>(
      '/api/admin/upload-csv',
      {
        method: 'POST',
        body: JSON.stringify({ datasetType, csvContent }),
      },
      true
    ),
};

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
