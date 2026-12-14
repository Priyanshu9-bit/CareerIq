# CareerIQ — AI Student Skill & Career Intelligence

> **Discover Your Potential. Bridge Your Skill Gaps. Build Your Future.**

CareerIQ is an explainable AI career intelligence platform that analyzes student profiles, extracts verified skills without fabrication, compares candidates against 20 structured technical roles using configurable multi-factor scoring and TF-IDF cosine similarity, identifies 3-state skill gaps fairly, generates prerequisite-ordered learning roadmaps from 115 real educational resources, and offers a real-time What-If Career Simulator and AI Career Assistant.

## Key Capabilities

1. **Multi-Mode Profile Builder**: Structured forms, Natural Language English extractor, and PDF/TXT resume parser with mandatory human review before saving.
2. **Evidence-Only NLP Skill Extraction**: 110+ skill taxonomy, synonym normalization, negation exclusion, and contextual proficiency tagging.
3. **Explainable Career Recommendation Engine**: Weighted scoring (`60% Required / 20% Preferred / 10% Education / 10% Projects & Interests`) + TF-IDF Cosine Similarity with real-time weight sliders.
4. **3-State Epistemic Skill Gap Intelligence**: Classifies role skills into *Demonstrated*, *Requiring Improvement*, and *Insufficient Information*—never labeling unmentioned skills as missing or deficient.
5. **Personalized Learning Roadmaps**: Week-by-week prerequisite-ordered study plans linked to real courses (MIT OCW, CS50, Kaggle, Fast.ai, MDN, official docs) with SQLite progress tracking.
6. **What-If Career Simulator**: Deterministically simulates acquiring new skills and visualizes cross-career spillover effects with a clear hypothetical planning notice.
7. **Career Comparison & AI Career Assistant**: Side-by-side 2–3 role comparison plus a server-side Gemini AI advisor with an automatic offline local contextual fallback engine.
8. **Admin Console & OpenAPI Docs**: Manage students, job roles, learning resources, CSV imports, and inspect `/api/docs`.

## Datasets Included (`/datasets`)
- `student_profiles.csv` — 105 diverse synthetic student profiles (CSE, IT, ECE, Mechanical, EEE, B.Des, BBA, MBA, B.Sc Statistics, plus zero-skill and incomplete edge cases).
- `job_roles.csv` — 20 technical and business career blueprints.
- `learning_resources.csv` — 115 curated educational resources with verified URLs.

## Installation & Running Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` (and `http://localhost:3000/api/docs` for Swagger API docs).

To run the mandatory validation test suite against all 105 student profiles:

```bash
npm run test:validation
```

## Live Hackathon 9-Step Demo Outline

1. **Sign In**: Click **1-Click Demo Student Login** (`ananya.sharma@careeriq.edu`, B.Tech CSE) from the Landing Page or Login Screen.
2. **Profile & NLP Extraction**: Open **Profile Builder**, test Natural Language extraction or PDF upload, review extracted skills/evidence, and save.
3. **Student Dashboard**: Review profile completion %, career readiness, Recharts compatibility bar chart, and switch demo personas (ECE, B.Des, DevOps, AI).
4. **Explainable AI Career Analysis**: Tune the 60/20/10/10 scoring sliders and inspect matched skills, TF-IDF cosine scores, and plain-English reasoning across Top 5 roles.
5. **3-State Skill Gap Dashboard**: Select a target role (e.g., Data Scientist or Machine Learning Engineer) and highlight how unmentioned skills are fairly marked *Insufficient Information* with 1-click confirmation.
6. **Personalized Learning Roadmap**: Open the week-wise study plan with real course URLs, capstone projects, and persistent completion checkboxes.
7. **What-If Career Simulator**: Add *Statistics*, *Machine Learning*, and *Data Visualization* to watch Data Scientist compatibility jump live alongside cross-career spillover charts.
8. **Career Comparison & AI Assistant**: Compare *Data Scientist vs AI Engineer* side-by-side, then ask the **AI Career Assistant** for tailored capstone project recommendations.
9. **Admin Console & API Docs**: Claim first-run Admin Access to inspect cohort analytics across all 105 profiles, edit job roles, upload CSV datasets, and open `/api/docs`.
