import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {
  getAllJobRoles,
  getAllLearningResources,
  getAllStudentsSummary,
  getProfileById,
} from '../server/db/database.ts';
import { extractProfileFromText } from '../server/ai/nlpExtractor.ts';
import {
  analyzeSkillGaps,
  generateLearningRoadmap,
  recommendCareers,
  simulateWhatIfCareer,
} from '../server/ai/recommendationEngine.ts';

interface CheckResult {
  name: string;
  passed: boolean;
  details: string;
}

async function runValidationSuite() {
  const roles = await getAllJobRoles();
  const resources = await getAllLearningResources();
  const studentSummaries = await getAllStudentsSummary(250);

  const checks: CheckResult[] = [];
  const recordCheck = async (name: string, fn: () => Promise<string> | string) => {
    try {
      const details = await fn();
      checks.push({ name, passed: true, details });
    } catch (err) {
      checks.push({
        name,
        passed: false,
        details: err instanceof Error ? err.message : String(err),
      });
    }
  };

  // 1. Dataset Integrity Check
  await recordCheck('Dataset Volume & Integrity', () => {
    assert.ok(studentSummaries.length >= 100, `Expected >= 100 students, got ${studentSummaries.length}`);
    assert.ok(roles.length >= 20, `Expected >= 20 job roles, got ${roles.length}`);
    assert.ok(resources.length >= 100, `Expected >= 100 resources, got ${resources.length}`);
    return `Verified ${studentSummaries.length} student profiles, ${roles.length} job roles, and ${resources.length} learning resources in PostgreSQL.`;
  });

  // 2. Test ALL 105 profiles through recommendation + skill gap + roadmap engines
  const roleDistribution = new Map<string, number>();
  let totalTestedProfiles = 0;
  let emptySkillProfilesTested = 0;
  let incompleteProfilesTested = 0;
  let multiInterestProfilesTested = 0;
  let nonCsEducationProfilesTested = 0;

  await recordCheck('Full Cohort Recommendation & Determinism Test (All 105 Profiles)', async () => {
    for (const summary of studentSummaries) {
      const profile = await getProfileById(summary.id);
      assert.ok(profile, `Missing hydrated profile for ${summary.id}`);
      totalTestedProfiles++;

      if (profile.skills.length === 0) emptySkillProfilesTested++;
      if (profile.skills.length <= 2 || !profile.projects.length) incompleteProfilesTested++;
      if (profile.interests.length >= 2) multiInterestProfilesTested++;
      if (!/cse|it|computer/i.test(profile.education)) nonCsEducationProfilesTested++;

      const run1 = recommendCareers(profile, roles);
      const run2 = recommendCareers(profile, roles);

      assert.equal(run1.length, roles.length, 'Must rank all job roles');
      for (let i = 0; i < 5; i++) {
        assert.equal(
          run1[i].matchPercentage,
          run2[i].matchPercentage,
          `Non-deterministic score for ${profile.id}`
        );
        assert.ok(
          run1[i].matchPercentage >= 0 && run1[i].matchPercentage <= 100,
          `Out-of-range score for ${profile.id}`
        );
      }

      if (profile.skills.length === 0) {
        assert.ok(
          run1[0].matchPercentage <= 25,
          `Zero-skill profile ${profile.id} scored too high: ${run1[0].matchPercentage}%`
        );
      }

      const top = run1[0];
      roleDistribution.set(top.jobTitle, (roleDistribution.get(top.jobTitle) || 0) + 1);

      const topRole = roles.find((r) => r.roleId === top.roleId)!;
      const gapRes = analyzeSkillGaps(profile, topRole);
      for (const gap of gapRes.skillGaps) {
        assert.ok(
          ['demonstrated', 'requires_improvement', 'insufficient_information'].includes(gap.status),
          `Invalid skill gap status: ${gap.status}`
        );
        if (gap.status === 'insufficient_information') {
          assert.equal(gap.currentProficiency, 'Not Mentioned');
          assert.ok(
            !gap.note.toLowerCase().includes('deficient'),
            'Must never label unmentioned skills as deficient'
          );
        }
      }

      const roadmap = generateLearningRoadmap(profile, topRole, resources);
      assert.ok(roadmap.steps.length >= 1, `Empty roadmap for ${profile.id}`);
      for (const step of roadmap.steps) {
        assert.ok(step.resourceUrl.startsWith('https://'), `Unsafe URL in roadmap: ${step.resourceUrl}`);
        assert.ok(
          !step.resourceId.startsWith('SYN-'),
          `Roadmap for ${profile.id} / ${topRole.jobTitle} fell back to synthetic step for ${step.skill}`
        );
      }
    }

    return `Successfully validated all ${totalTestedProfiles} profiles (including ${emptySkillProfilesTested} zero-skill, ${incompleteProfilesTested} incomplete, ${multiInterestProfilesTested} multi-interest, and ${nonCsEducationProfilesTested} non-CS education profiles) with 100% deterministic scoring and 100% dataset-backed roadmap resources.`;
  });

  // 3. NLP Skill Extraction: Zero Fabricated Skills, Clause Splitting, Fuzzy Normalization & Ambiguity Handling
  await recordCheck('NLP Extraction — Zero Fabrication, Clause Splitting, Typos & Negation', () => {
    const sample1 =
      'I have experience in Python programming, database management and machine learning.';
    const res1 = extractProfileFromText(sample1);
    const names1 = res1.skills.map((s) => s.canonical);
    assert.ok(names1.includes('Python'), 'Must extract Python');
    assert.ok(names1.includes('Database Management'), 'Must extract Database Management');
    assert.ok(names1.includes('Machine Learning'), 'Must extract Machine Learning');
    assert.ok(!names1.includes('TensorFlow'), 'Must NOT fabricate TensorFlow');
    assert.ok(!names1.includes('SQL'), 'Must NOT infer SQL when only database management is stated');

    const sample2 =
      'I am a B.Tech CSE student who built a web portal in React and SQL, but I have no experience in Java or Docker.';
    const res2 = extractProfileFromText(sample2);
    const names2 = res2.skills.map((s) => s.canonical);
    assert.equal(res2.education, 'B.Tech CSE');
    assert.ok(names2.includes('React'), 'Must extract React');
    assert.ok(names2.includes('SQL'), 'Must extract SQL');
    assert.ok(!names2.includes('Java'), 'Must exclude negated Java');
    assert.ok(!names2.includes('Docker'), 'Must exclude negated Docker');

    // Prompt reference example: separate project vs certification cleanly and zero false positives
    const sample3 =
      'I am a B.Tech CSE student. I know Python, SQL, HTML and CSS. I developed a student management system and completed a Python certification. I want to become a data scientist.';
    const res3 = extractProfileFromText(sample3);
    const names3 = res3.skills.map((s) => s.canonical);
    assert.deepEqual(
      new Set(names3),
      new Set(['Python', 'SQL', 'HTML', 'CSS']),
      `Expected strictly Python/SQL/HTML/CSS without false positives, got: ${JSON.stringify(names3)}`
    );
    assert.equal(res3.education, 'B.Tech CSE');
    assert.ok(res3.projects.some((p) => /^student management system$/i.test(p.title)), `Unexpected project title: ${JSON.stringify(res3.projects)}`);
    assert.ok(res3.certifications.some((c) => /python certification/i.test(c)), `Missing certification: ${JSON.stringify(res3.certifications)}`);
    assert.ok(res3.interests.includes('Data Scientist'), 'Must extract Data Scientist interest');

    // Fuzzy spelling variant normalization
    const sample4 = 'I work with Pyhton, Javasript, ReactJS, Postgress and Machin Learning, plus CAD.';
    const res4 = extractProfileFromText(sample4);
    const names4 = res4.skills.map((s) => s.canonical);
    assert.ok(names4.includes('Python'), 'Must normalize Pyhton -> Python');
    assert.ok(names4.includes('JavaScript'), 'Must normalize Javasript -> JavaScript');
    assert.ok(names4.includes('React'), 'Must normalize ReactJS -> React');
    assert.ok(names4.includes('PostgreSQL'), 'Must normalize Postgress -> PostgreSQL');
    assert.ok(names4.includes('Machine Learning'), 'Must normalize Machin Learning -> Machine Learning');
    assert.ok(res4.unrecognizedTerms.includes('CAD'), 'Must surface unmapped term CAD honestly');

    // Ambiguous / incomplete input handling
    const sample5 = 'I am a college student interested in technology and exploring careers.';
    const res5 = extractProfileFromText(sample5);
    assert.equal(res5.skills.length, 0, 'Must not fabricate skills for ambiguous input');
    assert.ok(
      res5.extractionNotes.some((n) => /broad or incomplete/i.test(n)),
      'Must add helpful guidance note for ambiguous input'
    );

    return 'Verified exact extraction, clean project/certification splitting, typo normalization, negation safety, unrecognized term reporting, and ambiguous input guidance.';
  });

  // 4. Unknown Skill Handling & Word-Boundary Project Safety
  await recordCheck('Unknown Skill Resilience & Word-Boundary Project Safety', async () => {
    const profile = await getProfileById('STU-087');
    assert.ok(profile, 'STU-087 must exist');
    const recs = recommendCareers(profile, roles);
    assert.ok(recs.length === roles.length && recs[0].matchPercentage > 0);

    // Ensure "Retail Email Maintenance" does NOT falsely trigger AI Engineer project match
    const aiRec = recommendCareers(
      {
        ...profile,
        projects: [
          {
            title: 'Retail Email Maintenance Tracker',
            description: 'Daily email schedule and retail maintenance log',
            technologies: ['Excel'],
            type: 'Academic',
          },
        ],
      },
      roles
    ).find((r) => r.jobTitle === 'AI Engineer')!;
    assert.equal(
      aiRec.relevantProjects.length,
      0,
      `False positive AI project match: ${JSON.stringify(aiRec.relevantProjects)}`
    );

    return `Profile STU-087 (Mechanical with unmapped skill CAD + Excel + Python) scored cleanly with top match ${recs[0].jobTitle} (${recs[0].matchPercentage}%), and word-boundary project checks prevented false AI substring matches.`;
  });

  // 5. What-If Career Simulator Consistency
  await recordCheck('What-If Career Simulator Mathematical Consistency', async () => {
    const ananya = await getProfileById('STU-001');
    assert.ok(ananya, 'STU-001 must exist');
    const sim = simulateWhatIfCareer(ananya, roles, 'ROLE-007', [
      { skill: 'Statistics', proficiency: 'Intermediate' },
      { skill: 'Machine Learning', proficiency: 'Intermediate' },
      { skill: 'Data Visualization', proficiency: 'Intermediate' },
    ]);
    assert.equal(sim.isHypothetical, true);
    assert.ok(
      sim.simulatedCompatibility > sim.originalCompatibility,
      `Expected simulated score (${sim.simulatedCompatibility}) > original (${sim.originalCompatibility})`
    );
    assert.ok(sim.newlyMatchedSkills.includes('Statistics'));
    assert.ok(sim.newlyMatchedSkills.includes('Machine Learning'));
    assert.ok(sim.newlyMatchedSkills.includes('Data Visualization'));
    return `STU-001 Data Scientist simulation jumped from ${sim.originalCompatibility}% to ${sim.simulatedCompatibility}% (+${sim.scoreDelta}%) with 3 newly matched skills.`;
  });

  // 6. Domain Alignment Spot Checks
  await recordCheck('Domain Alignment Spot Checks (CSE / ECE / Design / DevOps)', async () => {
    const mlStudent = (await getProfileById('STU-003'))!;
    const eceStudent = (await getProfileById('STU-004'))!;
    const designStudent = (await getProfileById('STU-007'))!;
    const devopsStudent = (await getProfileById('STU-008'))!;

    const mlTop = recommendCareers(mlStudent, roles)[0];
    const eceTop = recommendCareers(eceStudent, roles)[0];
    const designTop = recommendCareers(designStudent, roles)[0];
    const devopsTop = recommendCareers(devopsStudent, roles)[0];

    assert.ok(['AI Engineer', 'Machine Learning Engineer'].includes(mlTop.jobTitle), `Unexpected ML top: ${mlTop.jobTitle}`);
    assert.equal(eceTop.jobTitle, 'Embedded Systems Engineer');
    assert.equal(designTop.jobTitle, 'UI/UX Designer');
    assert.ok(['DevOps Engineer', 'Cloud Engineer'].includes(devopsTop.jobTitle), `Unexpected DevOps top: ${devopsTop.jobTitle}`);

    return `Verified domain accuracy: STU-003 -> ${mlTop.jobTitle} (${mlTop.matchPercentage}%), STU-004 -> ${eceTop.jobTitle} (${eceTop.matchPercentage}%), STU-007 -> ${designTop.jobTitle} (${designTop.matchPercentage}%), STU-008 -> ${devopsTop.jobTitle} (${devopsTop.matchPercentage}%).`;
  });

  const failed = checks.filter((c) => !c.passed);
  const docsDir = path.resolve(process.cwd(), 'documentation');
  if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });

  const distLines = Array.from(roleDistribution.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([role, cnt]) => `| ${role} | ${cnt} |`)
    .join('\n');

  const reportMd = `# CareerIQ Automated Validation & Testing Report

**Execution Timestamp:** ${new Date().toISOString()}  
**Total Checks:** ${checks.length}  
**Passed:** ${checks.length - failed.length}  
**Failed:** ${failed.length}  

## 1. Validation Summary

| Test Suite | Status | Verification Details |
| :--- | :--- | :--- |
${checks.map((c) => `| ${c.name} | ${c.passed ? 'PASS' : 'FAIL'} | ${c.details} |`).join('\n')}

## 2. Dataset Coverage Metrics

- **Total Student Profiles Tested:** ${totalTestedProfiles}
- **Zero-Skill Edge Cases:** ${emptySkillProfilesTested}
- **Incomplete / Early-Stage Profiles:** ${incompleteProfilesTested}
- **Multi-Interest Profiles:** ${multiInterestProfilesTested}
- **Non-CS Education Backgrounds:** ${nonCsEducationProfilesTested}
- **Job Roles Evaluated Per Student:** ${roles.length} (${totalTestedProfiles * roles.length} total student-role evaluations)
- **Curated Learning Resources Verified:** ${resources.length}

## 3. Cohort Top-1 Career Distribution Across All ${totalTestedProfiles} Profiles

| Top Recommended Career | Student Count |
| :--- | ---: |
${distLines}
`;

  fs.writeFileSync(path.join(docsDir, 'testing_report.md'), reportMd, 'utf-8');

  console.log('\n=== CareerIQ Validation Suite ===');
  for (const c of checks) {
    console.log(`[${c.passed ? 'PASS' : 'FAIL'}] ${c.name}: ${c.details}`);
  }
  console.log(`\nWrote documentation/testing_report.md`);

  if (failed.length > 0) {
    process.exit(1);
  }
  process.exit(0);
}

runValidationSuite().catch((err) => {
  console.error(err);
  process.exit(1);
});
