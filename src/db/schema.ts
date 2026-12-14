import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  real,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  role: text('role').notNull().default('student'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studentProfiles = pgTable('student_profiles', {
  id: text('id').primaryKey(),
  userId: integer('user_id')
    .unique()
    .references(() => users.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  education: text('education').notNull().default(''),
  college: text('college').notNull().default(''),
  graduationYear: integer('graduation_year').notNull().default(2026),
  softSkillsJson: text('soft_skills_json').notNull().default('[]'),
  internshipsJson: text('internships_json').notNull().default('[]'),
  experience: text('experience').notNull().default(''),
  interestsJson: text('interests_json').notNull().default('[]'),
  rawBio: text('raw_bio').notNull().default(''),
  isDatasetSeed: boolean('is_dataset_seed').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const skills = pgTable(
  'skills',
  {
    id: serial('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => studentProfiles.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    canonical: text('canonical').notNull(),
    category: text('category').notNull().default('Technical'),
    proficiency: text('proficiency').notNull().default('Intermediate'),
    evidence: text('evidence').notNull().default(''),
  },
  (table) => [index('idx_skills_profile').on(table.profileId)]
);

export const projects = pgTable(
  'projects',
  {
    id: serial('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => studentProfiles.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    technologiesJson: text('technologies_json').notNull().default('[]'),
    projectType: text('project_type').notNull().default('Academic'),
  },
  (table) => [index('idx_projects_profile').on(table.profileId)]
);

export const certifications = pgTable('certifications', {
  id: serial('id').primaryKey(),
  profileId: text('profile_id')
    .notNull()
    .references(() => studentProfiles.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
});

export const jobRoles = pgTable('job_roles', {
  roleId: text('role_id').primaryKey(),
  jobTitle: text('job_title').notNull(),
  description: text('description').notNull(),
  requiredSkillsJson: text('required_skills_json').notNull().default('[]'),
  preferredSkillsJson: text('preferred_skills_json').notNull().default('[]'),
  educationRequirementsJson: text('education_requirements_json').notNull().default('[]'),
  experienceLevel: text('experience_level').notNull().default('Entry-Level'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const learningResources = pgTable(
  'learning_resources',
  {
    resourceId: text('resource_id').primaryKey(),
    skill: text('skill').notNull(),
    resourceName: text('resource_name').notNull(),
    description: text('description').notNull(),
    difficultyLevel: text('difficulty_level').notNull().default('Beginner'),
    resourceType: text('resource_type').notNull().default('Course'),
    duration: text('duration').notNull().default('2 weeks'),
    resourceUrl: text('resource_url').notNull(),
  },
  (table) => [index('idx_resources_skill').on(table.skill)]
);

export const careerRecommendations = pgTable(
  'career_recommendations',
  {
    id: serial('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => studentProfiles.id, { onDelete: 'cascade' }),
    roleId: text('role_id')
      .notNull()
      .references(() => jobRoles.roleId, { onDelete: 'cascade' }),
    matchPercentage: real('match_percentage').notNull(),
    readinessScore: real('readiness_score').notNull(),
    explanation: text('explanation').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('idx_recs_profile').on(table.profileId)]
);

export const skillGaps = pgTable('skill_gaps', {
  id: serial('id').primaryKey(),
  profileId: text('profile_id')
    .notNull()
    .references(() => studentProfiles.id, { onDelete: 'cascade' }),
  roleId: text('role_id')
    .notNull()
    .references(() => jobRoles.roleId, { onDelete: 'cascade' }),
  skill: text('skill').notNull(),
  status: text('status').notNull(),
  priority: text('priority').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const learningProgress = pgTable(
  'learning_progress',
  {
    id: serial('id').primaryKey(),
    profileId: text('profile_id')
      .notNull()
      .references(() => studentProfiles.id, { onDelete: 'cascade' }),
    roleId: text('role_id').notNull(),
    resourceId: text('resource_id').notNull(),
    skill: text('skill').notNull(),
    completed: boolean('completed').notNull().default(false),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('uq_learning_progress_step').on(table.profileId, table.roleId, table.resourceId),
  ]
);

export const activityLogs = pgTable('activity_logs', {
  id: serial('id').primaryKey(),
  userId: integer('user_id'),
  action: text('action').notNull(),
  details: text('details').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one }) => ({
  profile: one(studentProfiles, {
    fields: [users.id],
    references: [studentProfiles.userId],
  }),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one, many }) => ({
  user: one(users, {
    fields: [studentProfiles.userId],
    references: [users.id],
  }),
  skills: many(skills),
  projects: many(projects),
  certifications: many(certifications),
  recommendations: many(careerRecommendations),
  gaps: many(skillGaps),
  progress: many(learningProgress),
}));
