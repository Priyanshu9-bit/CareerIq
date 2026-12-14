export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  role: 'student' | 'admin';
}

export interface StudentSkill {
  name: string;
  canonical: string;
  category: string;
  proficiency: ProficiencyLevel;
  evidence?: string;
}

export interface StudentProject {
  title: string;
  description: string;
  technologies: string[];
  type: 'Academic' | 'Personal' | 'Internship';
}

export interface StudentProfile {
  id: string;
  userId?: number;
  name: string;
  email: string;
  education: string;
  college: string;
  graduationYear: number;
  skills: StudentSkill[];
  softSkills: string[];
  projects: StudentProject[];
  certifications: string[];
  internships: string[];
  experience: string;
  interests: string[];
  rawBio?: string;
  updatedAt?: string;
}

export interface JobRole {
  roleId: string;
  jobTitle: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  educationRequirements: string[];
  experienceLevel: string;
}

export interface LearningResource {
  resourceId: string;
  skill: string;
  resourceName: string;
  description: string;
  difficultyLevel: string;
  resourceType: string;
  duration: string;
  resourceUrl: string;
}

export interface ScoringWeights {
  requiredSkill: number;
  preferredSkill: number;
  education: number;
  projectAndInterest: number;
}

export type SkillGapStatus =
  | 'demonstrated'
  | 'requires_improvement'
  | 'insufficient_information';

export interface SkillGapItem {
  skill: string;
  category: string;
  requirementType: 'Required' | 'Preferred';
  status: SkillGapStatus;
  currentProficiency: ProficiencyLevel | 'Not Mentioned';
  targetProficiency: ProficiencyLevel;
  priority: 'High' | 'Medium' | 'Low';
  note: string;
}

export interface CareerRecommendation {
  roleId: string;
  jobTitle: string;
  description: string;
  experienceLevel: string;
  matchPercentage: number;
  readinessScore: number;
  breakdown: {
    requiredSkillScore: number;
    preferredSkillScore: number;
    educationScore: number;
    projectInterestScore: number;
    tfidfCosineScore: number;
  };
  requiredSkillsMatched: string[];
  requiredSkillsUnverified: string[];
  requiredSkillsNeedingImprovement: string[];
  preferredSkillsMatched: string[];
  preferredSkillsUnverified: string[];
  relevantProjects: string[];
  educationCompatibility: {
    compatible: boolean;
    score: number;
    reason: string;
  };
  strengths: string[];
  skillGaps: SkillGapItem[];
  explanation: string;
}

export interface RoadmapStep {
  phase: number;
  weekRange: string;
  skill: string;
  priority: 'Critical' | 'High' | 'Recommended';
  statusReason: string;
  currentProficiency: string;
  targetProficiency: ProficiencyLevel;
  resourceId: string;
  courseName: string;
  resourceType: string;
  estimatedDuration: string;
  difficulty: string;
  practicalProject: string;
  resourceUrl: string;
  completed?: boolean;
}

export interface RoadmapResponse {
  roleId: string;
  jobTitle: string;
  totalEstimatedWeeks: number;
  completedSteps: number;
  totalSteps: number;
  steps: RoadmapStep[];
}

export interface SimulationResult {
  isHypothetical: true;
  disclaimer: string;
  targetRoleId: string;
  targetRoleTitle: string;
  addedSkills: Array<{ skill: string; proficiency: ProficiencyLevel }>;
  originalCompatibility: number;
  simulatedCompatibility: number;
  scoreDelta: number;
  newlyMatchedSkills: string[];
  remainingGaps: SkillGapItem[];
  allRolesComparison: Array<{
    roleId: string;
    jobTitle: string;
    originalScore: number;
    simulatedScore: number;
    delta: number;
  }>;
}

export interface ActivityItem {
  id: number;
  action: string;
  details: string;
  createdAt: string;
}

export type AppView =
  | 'landing'
  | 'login'
  | 'register'
  | 'dashboard'
  | 'profile'
  | 'analysis'
  | 'skill-gap'
  | 'roadmap'
  | 'simulator'
  | 'comparison'
  | 'assistant'
  | 'admin';
