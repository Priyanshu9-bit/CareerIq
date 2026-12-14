# CareerIQ System Architecture

## 1. Overview
CareerIQ is a full-stack AI Student Skill & Career Intelligence platform designed for transparent career discovery, epistemic skill gap classification, prerequisite-ordered learning roadmaps, and deterministic scenario simulation.

## 2. Architecture Layers

### Frontend (React 19 + TypeScript + Vite + Tailwind CSS v4)
- **Views**: Landing Page, Authentication (Student Login/Register + First-Run Admin Claim), Student Dashboard, Profile Builder (Structured + Natural Language + PDF Resume Upload), AI Career Analysis, 3-State Skill Gap Dashboard, Personalized Learning Roadmap, What-If Career Simulator, Career Comparison, AI Career Assistant, and Admin Console.
- **Data Visualization**: Interactive Recharts charts (Career Compatibility Bar, Skill Category Distribution, Proficiency Comparison, Cross-Career Simulator Spillover, Admin Cohort Analytics).
- **Session Handling**: Server-verified JWT (`Authorization: Bearer`) retained strictly in JS/React memory with SPA navigation.

### Backend (Express + TypeScript + OpenAPI 3.0)
- Single full-stack entrypoint (`server.ts`) mounting REST API endpoints under `/api/*`, interactive Swagger documentation at `/api/docs` + `/api/openapi.json`, and Vite middleware (dev) / compiled `dist/` bundle (production) on port 3000.
- Server-side `crypto.scryptSync` password hashing with per-user salts and `jose` HS256 JWT tokens.

### AI / NLP Intelligence Engine (`server/ai/`)
1. **Skill Taxonomy (`taxonomy.ts`)**: 110+ canonical skills across 11 categories, normalized synonym dictionary, prerequisite DAG, and practical portfolio project recommendations.
2. **Evidence-Grounded NLP Extractor (`nlpExtractor.ts`)**:
   - Longest-match boundary-safe regex extraction with negation clause filtering.
   - Evidence-based proficiency tagging (`Beginner` / `Intermediate` / `Advanced`) only when textual evidence supports it.
   - Pure Node `zlib` FlateDecode PDF content stream text extractor.
3. **Explainable Recommendation Engine (`recommendationEngine.ts`)**:
   - Configurable weighted scoring (default: Required Skills 60%, Preferred Skills 20%, Education 10%, Projects & Interests 10%).
   - Live TF-IDF Vectorizer + Cosine Similarity over the job-role corpus and student profile text.
   - 3-State Skill Gap Classifier: `demonstrated`, `requires_improvement`, and `insufficient_information` (never treating omitted data as proof of deficiency).
   - Prerequisite-ordered Learning Roadmap generator backed by `learning_resources.csv`.
   - Deterministic What-If Career Simulator executing the identical scoring function on hypothetical skill additions.
4. **AI Career Assistant (`careerAssistant.ts`)**:
   - Server-side `@google/genai` (`gemini-4-hydrogen`) grounded in live student profile, calculated scores, and curated resources.
   - Zero-API-key local contextual fallback engine ensuring uninterrupted operation offline.

### Database & PostgreSQL Migration Readiness (`server/db/database.ts`)
- Built on Node 22's native SQLite (`node:sqlite`) with normalized relational tables:
  `users`, `student_profiles`, `skills`, `projects`, `certifications`, `job_roles`, `learning_resources`, `career_recommendations`, `skill_gaps`, `learning_progress`, and `activity_logs`.
- All queries use parameterized prepared statements and standard ANSI SQL patterns so migrating to PostgreSQL requires only swapping the connection adapter via `DATABASE_URL`.
