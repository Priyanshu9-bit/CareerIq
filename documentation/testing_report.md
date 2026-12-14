# CareerIQ Automated Validation & Testing Report

**Execution Timestamp:** 2026-12-14T10:48:11.620Z  
**Total Checks:** 6  
**Passed:** 6  
**Failed:** 0  

## 1. Validation Summary

| Test Suite | Status | Verification Details |
| :--- | :--- | :--- |
| Dataset Volume & Integrity | PASS | Verified 106 student profiles, 20 job roles, and 126 learning resources in PostgreSQL. |
| Full Cohort Recommendation & Determinism Test (All 105 Profiles) | PASS | Successfully validated all 106 profiles (including 2 zero-skill, 5 incomplete, 86 multi-interest, and 32 non-CS education profiles) with 100% deterministic scoring and 100% dataset-backed roadmap resources. |
| NLP Extraction — Zero Fabrication, Clause Splitting, Typos & Negation | PASS | Verified exact extraction, clean project/certification splitting, typo normalization, negation safety, unrecognized term reporting, and ambiguous input guidance. |
| Unknown Skill Resilience & Word-Boundary Project Safety | PASS | Profile STU-087 (Mechanical with unmapped skill CAD + Excel + Python) scored cleanly with top match Data Analyst (34.9%), and word-boundary project checks prevented false AI substring matches. |
| What-If Career Simulator Mathematical Consistency | PASS | STU-001 Data Scientist simulation jumped from 47.8% to 76% (+28.2%) with 3 newly matched skills. |
| Domain Alignment Spot Checks (CSE / ECE / Design / DevOps) | PASS | Verified domain accuracy: STU-003 -> AI Engineer (69.5%), STU-004 -> Embedded Systems Engineer (82.4%), STU-007 -> UI/UX Designer (84.1%), STU-008 -> DevOps Engineer (84.4%). |

## 2. Dataset Coverage Metrics

- **Total Student Profiles Tested:** 106
- **Zero-Skill Edge Cases:** 2
- **Incomplete / Early-Stage Profiles:** 5
- **Multi-Interest Profiles:** 86
- **Non-CS Education Backgrounds:** 32
- **Job Roles Evaluated Per Student:** 20 (2120 total student-role evaluations)
- **Curated Learning Resources Verified:** 126

## 3. Cohort Top-1 Career Distribution Across All 106 Profiles

| Top Recommended Career | Student Count |
| :--- | ---: |
| Embedded Systems Engineer | 9 |
| Data Analyst | 9 |
| Python Developer | 8 |
| Frontend Developer | 8 |
| Data Scientist | 8 |
| Business Analyst | 6 |
| Cloud Engineer | 6 |
| AI Engineer | 5 |
| Java Developer | 5 |
| Cybersecurity Analyst | 5 |
| Software Engineer | 5 |
| Mobile App Developer | 5 |
| UI/UX Designer | 4 |
| Database Administrator | 4 |
| Network Engineer | 4 |
| QA Engineer | 4 |
| Full Stack Developer | 4 |
| Machine Learning Engineer | 3 |
| DevOps Engineer | 2 |
| Backend Developer | 2 |
