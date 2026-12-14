import type {
  CareerRecommendation,
  JobRole,
  LearningResource,
  ProficiencyLevel,
  RoadmapStep,
  ScoringWeights,
  SimulationResult,
  SkillGapItem,
  StudentProfile,
  StudentSkill,
} from '../types.ts';
import {
  getPracticalProjectForSkill,
  getSkillCategory,
  getSkillPrerequisites,
  normalizeSkillName,
} from './taxonomy.ts';

export const DEFAULT_WEIGHTS: ScoringWeights = {
  requiredSkill: 60,
  preferredSkill: 20,
  education: 10,
  projectAndInterest: 10,
};

const PROFICIENCY_SCORE: Record<ProficiencyLevel, number> = {
  Beginner: 0.72,
  Intermediate: 0.92,
  Advanced: 1.0,
};

function targetProficiencyForRole(role: JobRole, requirementType: 'Required' | 'Preferred'): ProficiencyLevel {
  if (requirementType === 'Preferred') return 'Intermediate';
  const lvl = role.experienceLevel.toLowerCase();
  if (lvl.includes('mid') && !lvl.includes('entry')) return 'Intermediate';
  return 'Intermediate';
}

function proficiencyRank(level: ProficiencyLevel): number {
  if (level === 'Advanced') return 3;
  if (level === 'Intermediate') return 2;
  return 1;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#./\s-]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

/**
 * Genuine TF-IDF + Cosine Similarity calculator over job role documents + student profile document.
 */
export function computeTfIdfCosineScores(profile: StudentProfile, roles: JobRole[]): Map<string, number> {
  const studentTokens = tokenize(
    [
      profile.education,
      ...profile.skills.map((s) => `${s.canonical} ${s.canonical}`),
      ...profile.softSkills,
      ...profile.projects.map((p) => `${p.title} ${p.description} ${p.technologies.join(' ')}`),
      ...profile.certifications,
      profile.experience,
      ...profile.interests,
    ].join(' ')
  );

  const roleDocs = roles.map((role) => ({
    roleId: role.roleId,
    tokens: tokenize(
      [
        role.jobTitle,
        role.jobTitle,
        role.description,
        ...role.requiredSkills.map((s) => `${s} ${s}`),
        ...role.preferredSkills,
        ...role.educationRequirements,
      ].join(' ')
    ),
  }));

  const allDocs = [studentTokens, ...roleDocs.map((d) => d.tokens)];
  const docCount = allDocs.length;

  // Document frequency
  const df = new Map<string, number>();
  for (const tokens of allDocs) {
    const unique = new Set(tokens);
    for (const term of unique) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const toTfIdfVector = (tokens: string[]): Map<string, number> => {
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) || 0) + 1);
    }
    const vec = new Map<string, number>();
    const len = tokens.length || 1;
    for (const [term, count] of tf.entries()) {
      const idf = Math.log((docCount + 1) / ((df.get(term) || 0) + 1)) + 1;
      vec.set(term, (count / len) * idf);
    }
    return vec;
  };

  const cosineSimilarity = (v1: Map<string, number>, v2: Map<string, number>): number => {
    let dot = 0;
    let mag1 = 0;
    let mag2 = 0;
    for (const val of v1.values()) mag1 += val * val;
    for (const val of v2.values()) mag2 += val * val;
    for (const [k, val1] of v1.entries()) {
      const val2 = v2.get(k);
      if (val2) dot += val1 * val2;
    }
    if (mag1 === 0 || mag2 === 0) return 0;
    return dot / (Math.sqrt(mag1) * Math.sqrt(mag2));
  };

  const studentVec = toTfIdfVector(studentTokens);
  const scores = new Map<string, number>();

  for (const rd of roleDocs) {
    const roleVec = toTfIdfVector(rd.tokens);
    const sim = cosineSimilarity(studentVec, roleVec);
    scores.set(rd.roleId, Math.round(sim * 1000) / 10); // 0 - 100 scale
  }
  return scores;
}

function evaluateEducation(studentEdu: string, roleRequirements: string[]): {
  compatible: boolean;
  score: number;
  reason: string;
} {
  const edu = (studentEdu || '').trim().toLowerCase();
  if (!edu) {
    return {
      compatible: true,
      score: 50,
      reason: 'Education details not yet specified; neutral baseline applied.',
    };
  }

  const reqs = roleRequirements.map((r) => r.toLowerCase());
  const exactMatch = reqs.some((r) => edu.includes(r) || r.includes(edu));
  if (exactMatch) {
    return {
      compatible: true,
      score: 100,
      reason: `${studentEdu} directly aligns with ${roleRequirements[0]} and listed degree criteria.`,
    };
  }

  const isEngineering = /b\.?tech|b\.?e\.|m\.?tech|engineering|cse|it|ece|eee|mechanical/.test(edu);
  const acceptsAnyEng = reqs.some((r) => r.includes('any engineering') || r.includes('b.tech any'));
  const acceptsAnyDegree = reqs.some((r) => r.includes('any degree'));

  if (acceptsAnyDegree) {
    return {
      compatible: true,
      score: 90,
      reason: `Role welcomes diverse academic backgrounds; ${studentEdu} is compatible.`,
    };
  }
  if (isEngineering && acceptsAnyEng) {
    return {
      compatible: true,
      score: 85,
      reason: `${studentEdu} qualifies under engineering degree compatibility.`,
    };
  }

  const isQuantitative = /math|stat|data|computer|mca|bca|physics|economics/.test(edu);
  const roleIsQuantitative = reqs.some((r) => /cse|it|computer|stat|math|data|mca/.test(r));
  if (isQuantitative && roleIsQuantitative) {
    return {
      compatible: true,
      score: 80,
      reason: `${studentEdu} provides strong analytical foundations transferable to this role.`,
    };
  }

  return {
    compatible: false,
    score: 55,
    reason: `${studentEdu} is adjacent to primary target degrees (${roleRequirements.slice(0, 2).join(', ')}); demonstrable projects bridge the gap.`,
  };
}

function buildStudentSkillLookup(skills: StudentSkill[]): Map<string, StudentSkill> {
  const map = new Map<string, StudentSkill>();
  for (const s of skills) {
    const norm = normalizeSkillName(s.canonical || s.name);
    const key = (norm ? norm.canonical : s.canonical || s.name).toLowerCase();
    const existing = map.get(key);
    if (!existing || proficiencyRank(s.proficiency) > proficiencyRank(existing.proficiency)) {
      map.set(key, {
        ...s,
        canonical: norm ? norm.canonical : s.canonical || s.name,
        category: norm ? norm.category : s.category || 'Technical',
      });
    }
  }
  return map;
}

export function analyzeSkillGaps(profile: StudentProfile, role: JobRole): {
  skillGaps: SkillGapItem[];
  readinessScore: number;
  demonstratedCount: number;
  improvementCount: number;
  insufficientInfoCount: number;
} {
  const skillLookup = buildStudentSkillLookup(profile.skills);
  // Also include soft skills explicitly listed in softSkills
  for (const soft of profile.softSkills || []) {
    const key = soft.toLowerCase();
    if (!skillLookup.has(key)) {
      skillLookup.set(key, {
        name: soft,
        canonical: soft,
        category: 'Soft Skill',
        proficiency: 'Intermediate',
      });
    }
  }

  const gaps: SkillGapItem[] = [];
  let requiredPoints = 0;
  let maxRequiredPoints = 0;
  let preferredPoints = 0;
  let maxPreferredPoints = 0;

  const evaluateSkillList = (skillNames: string[], requirementType: 'Required' | 'Preferred') => {
    for (const rawSkill of skillNames) {
      const norm = normalizeSkillName(rawSkill);
      const canonical = norm ? norm.canonical : rawSkill;
      const key = canonical.toLowerCase();
      const targetProf = targetProficiencyForRole(role, requirementType);
      const studentMatch = skillLookup.get(key);

      if (requirementType === 'Required') maxRequiredPoints += 1;
      else maxPreferredPoints += 1;

      if (!studentMatch) {
        // CRITICAL: Never label unknown/unmentioned skills as "missing" or "deficient"
        gaps.push({
          skill: canonical,
          category: getSkillCategory(canonical),
          requirementType,
          status: 'insufficient_information',
          currentProficiency: 'Not Mentioned',
          targetProficiency: targetProf,
          priority: requirementType === 'Required' ? 'High' : 'Low',
          note: `Not mentioned in your current profile. Missing data is not proof you lack ${canonical}—confirm if you already know it or add it to your learning plan.`,
        });
      } else {
        const studentRank = proficiencyRank(studentMatch.proficiency);
        const targetRank = proficiencyRank(targetProf);
        const weight = PROFICIENCY_SCORE[studentMatch.proficiency];

        if (requirementType === 'Required') requiredPoints += weight;
        else preferredPoints += weight;

        if (studentRank >= targetRank) {
          gaps.push({
            skill: canonical,
            category: getSkillCategory(canonical),
            requirementType,
            status: 'demonstrated',
            currentProficiency: studentMatch.proficiency,
            targetProficiency: targetProf,
            priority: 'Low',
            note: `Demonstrated at ${studentMatch.proficiency} level (${studentMatch.evidence || 'verified on profile'}).`,
          });
        } else {
          gaps.push({
            skill: canonical,
            category: getSkillCategory(canonical),
            requirementType,
            status: 'requires_improvement',
            currentProficiency: studentMatch.proficiency,
            targetProficiency: targetProf,
            priority: requirementType === 'Required' ? 'High' : 'Medium',
            note: `Currently at ${studentMatch.proficiency} level; advancing to ${targetProf} will strengthen readiness for ${role.jobTitle}.`,
          });
        }
      }
    }
  };

  evaluateSkillList(role.requiredSkills, 'Required');
  evaluateSkillList(role.preferredSkills, 'Preferred');

  const reqRatio = maxRequiredPoints > 0 ? requiredPoints / maxRequiredPoints : 0;
  const prefRatio = maxPreferredPoints > 0 ? preferredPoints / maxPreferredPoints : 0;
  const readinessScore = Math.round((reqRatio * 0.78 + prefRatio * 0.22) * 100);

  return {
    skillGaps: gaps,
    readinessScore,
    demonstratedCount: gaps.filter((g) => g.status === 'demonstrated').length,
    improvementCount: gaps.filter((g) => g.status === 'requires_improvement').length,
    insufficientInfoCount: gaps.filter((g) => g.status === 'insufficient_information').length,
  };
}

export function recommendCareers(
  profile: StudentProfile,
  roles: JobRole[],
  weights: ScoringWeights = DEFAULT_WEIGHTS
): CareerRecommendation[] {
  const totalWeight =
    weights.requiredSkill + weights.preferredSkill + weights.education + weights.projectAndInterest || 100;
  const wReq = weights.requiredSkill / totalWeight;
  const wPref = weights.preferredSkill / totalWeight;
  const wEdu = weights.education / totalWeight;
  const wProj = weights.projectAndInterest / totalWeight;

  const skillLookup = buildStudentSkillLookup(profile.skills);
  for (const soft of profile.softSkills || []) {
    const key = soft.toLowerCase();
    if (!skillLookup.has(key)) {
      skillLookup.set(key, {
        name: soft,
        canonical: soft,
        category: 'Soft Skill',
        proficiency: 'Intermediate',
      });
    }
  }

  const tfidfScores = computeTfIdfCosineScores(profile, roles);

  const recommendations: CareerRecommendation[] = roles.map((role) => {
    const { skillGaps, readinessScore } = analyzeSkillGaps(profile, role);

    const requiredMatched: string[] = [];
    const requiredNeedingImprovement: string[] = [];
    const requiredUnverified: string[] = [];
    let requiredScoreSum = 0;

    for (const reqSkill of role.requiredSkills) {
      const norm = normalizeSkillName(reqSkill);
      const canonical = norm ? norm.canonical : reqSkill;
      const found = skillLookup.get(canonical.toLowerCase());
      if (found) {
        requiredMatched.push(canonical);
        requiredScoreSum += PROFICIENCY_SCORE[found.proficiency];
        if (found.proficiency === 'Beginner') {
          requiredNeedingImprovement.push(canonical);
        }
      } else {
        requiredUnverified.push(canonical);
      }
    }

    const preferredMatched: string[] = [];
    const preferredUnverified: string[] = [];
    let preferredScoreSum = 0;

    for (const prefSkill of role.preferredSkills) {
      const norm = normalizeSkillName(prefSkill);
      const canonical = norm ? norm.canonical : prefSkill;
      const found = skillLookup.get(canonical.toLowerCase());
      if (found) {
        preferredMatched.push(canonical);
        preferredScoreSum += PROFICIENCY_SCORE[found.proficiency];
      } else {
        preferredUnverified.push(canonical);
      }
    }

    const requiredSkillScore =
      role.requiredSkills.length > 0 ? Math.round((requiredScoreSum / role.requiredSkills.length) * 100) : 0;
    const preferredSkillScore =
      role.preferredSkills.length > 0 ? Math.round((preferredScoreSum / role.preferredSkills.length) * 100) : 0;

    const eduEval = evaluateEducation(profile.education, role.educationRequirements);
    const tfidfScore = tfidfScores.get(role.roleId) || 0;

    // Project & interest relevance (word-boundary safe so "AI" never matches "email"/"retail")
    const roleSkillMatchers = [...role.requiredSkills, ...role.preferredSkills].map((s) => {
      const escaped = s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const startBound = /^[a-z0-9]/i.test(s) ? '(?<![a-z0-9_+#])' : '';
      const endBound = /[a-z0-9]$/i.test(s) ? '(?![a-z0-9_+#])' : '';
      return new RegExp(`${startBound}${escaped}${endBound}`, 'i');
    });
    const titleWords = role.jobTitle
      .toLowerCase()
      .split(/[\s/]+/)
      .filter((w) => w.length >= 2 && !['engineer', 'developer', 'analyst', 'designer', 'administrator'].includes(w));
    const titleMatchers = titleWords.map((w) => {
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i');
    });

    const relevantProjects: string[] = [];
    for (const proj of profile.projects || []) {
      const projText = `${proj.title} ${proj.description} ${proj.technologies.join(' ')}`;
      const skillHit = roleSkillMatchers.some((re) => re.test(projText));
      const titleHit = titleMatchers.some((re) => re.test(projText));
      if (skillHit || titleHit) {
        relevantProjects.push(proj.title);
      }
    }

    const interestMatch = (profile.interests || []).some((interest) => {
      const iLow = interest.toLowerCase();
      const titleLow = role.jobTitle.toLowerCase();
      return (
        iLow === titleLow ||
        iLow.includes(titleLow) ||
        titleLow.includes(iLow) ||
        titleLow.split(' ').some((w) => w.length > 3 && iLow.includes(w))
      );
    });

    const projectPortion = Math.min(1, relevantProjects.length / 2) * 50;
    const interestPortion = interestMatch ? 35 : 0;
    const semanticPortion = Math.min(15, tfidfScore * 0.35);
    const projectInterestScore = Math.round(Math.min(100, projectPortion + interestPortion + semanticPortion));

    // Blend TF-IDF cosine subtly into skill matching only when student actually has skills (zero-skill profiles stay honest!)
    const hasAnySkills = skillLookup.size > 0;
    const rawWeighted =
      requiredSkillScore * wReq +
      preferredSkillScore * wPref +
      eduEval.score * wEdu +
      projectInterestScore * wProj;

    const matchPercentage = hasAnySkills
      ? Math.round(Math.min(99, rawWeighted) * 10) / 10
      : Math.round(Math.min(25, eduEval.score * wEdu + projectInterestScore * wProj) * 10) / 10;

    // Build clear strengths & plain-English evidence explanation
    const strengths: string[] = [];
    if (requiredMatched.length > 0) {
      strengths.push(
        `Matched ${requiredMatched.length}/${role.requiredSkills.length} core skills (${requiredMatched.join(', ')})`
      );
    }
    if (preferredMatched.length > 0) {
      strengths.push(`Bonus alignment in preferred tools (${preferredMatched.slice(0, 4).join(', ')})`);
    }
    if (relevantProjects.length > 0) {
      strengths.push(`Hands-on project evidence: ${relevantProjects.slice(0, 2).join(', ')}`);
    }
    if (interestMatch) {
      strengths.push(`Directly aligns with your stated career interest in ${role.jobTitle}`);
    }
    if (eduEval.compatible && eduEval.score >= 85) {
      strengths.push(eduEval.reason);
    }
    if (strengths.length === 0) {
      strengths.push('Add your technical skills or projects to surface concrete role evidence.');
    }

    const explanationParts: string[] = [];
    explanationParts.push(
      `Scored ${matchPercentage}% based on ${requiredMatched.length}/${role.requiredSkills.length} required skills (${requiredSkillScore}%), ${preferredMatched.length}/${role.preferredSkills.length} preferred skills (${preferredSkillScore}%), education fit (${eduEval.score}%), and project/interest alignment (${projectInterestScore}%, TF-IDF cosine ${tfidfScore}%).`
    );
    if (requiredUnverified.length > 0) {
      explanationParts.push(
        `${requiredUnverified.length} required skill(s) (${requiredUnverified.slice(0, 4).join(', ')}) have insufficient profile information and are not assumed absent.`
      );
    }
    if (requiredNeedingImprovement.length > 0) {
      explanationParts.push(
        `Strengthening ${requiredNeedingImprovement.join(', ')} from Beginner to Intermediate will raise career readiness.`
      );
    }

    return {
      roleId: role.roleId,
      jobTitle: role.jobTitle,
      description: role.description,
      experienceLevel: role.experienceLevel,
      matchPercentage,
      readinessScore,
      breakdown: {
        requiredSkillScore,
        preferredSkillScore,
        educationScore: eduEval.score,
        projectInterestScore,
        tfidfCosineScore: tfidfScore,
      },
      requiredSkillsMatched: requiredMatched,
      requiredSkillsUnverified: requiredUnverified,
      requiredSkillsNeedingImprovement: requiredNeedingImprovement,
      preferredSkillsMatched: preferredMatched,
      preferredSkillsUnverified: preferredUnverified,
      relevantProjects,
      educationCompatibility: eduEval,
      strengths,
      skillGaps,
      explanation: explanationParts.join(' '),
    };
  });

  return recommendations.sort((a, b) => b.matchPercentage - a.matchPercentage);
}

function parseWeeks(duration: string): number {
  const m = duration.match(/(\d+)\s*week/i);
  return m ? Number(m[1]) : 3;
}

export function generateLearningRoadmap(
  profile: StudentProfile,
  role: JobRole,
  resources: LearningResource[],
  progressMap: Record<string, boolean> = {}
): {
  roleId: string;
  jobTitle: string;
  totalEstimatedWeeks: number;
  completedSteps: number;
  totalSteps: number;
  steps: RoadmapStep[];
} {
  const { skillGaps } = analyzeSkillGaps(profile, role);
  const demonstratedSet = new Set(
    skillGaps.filter((g) => g.status === 'demonstrated').map((g) => g.skill.toLowerCase())
  );

  // Target skills to learn or level up
  const actionableGaps = skillGaps.filter(
    (g) => g.status === 'insufficient_information' || g.status === 'requires_improvement'
  );

  // Inject prerequisite skills if missing and not demonstrated
  const orderedSkills: Array<{
    skill: string;
    priority: 'Critical' | 'High' | 'Recommended';
    currentProficiency: string;
    targetProficiency: ProficiencyLevel;
    reason: string;
  }> = [];
  const addedKeys = new Set<string>();

  const addSkillWithPrereqs = (gap: SkillGapItem) => {
    const prereqs = getSkillPrerequisites(gap.skill);
    for (const pr of prereqs) {
      const prKey = pr.toLowerCase();
      if (!demonstratedSet.has(prKey) && !addedKeys.has(prKey)) {
        addedKeys.add(prKey);
        orderedSkills.push({
          skill: pr,
          priority: 'Critical',
          currentProficiency: 'Not Mentioned',
          targetProficiency: 'Intermediate',
          reason: `Foundational prerequisite before advancing into ${gap.skill}.`,
        });
      }
    }
    const key = gap.skill.toLowerCase();
    if (!addedKeys.has(key)) {
      addedKeys.add(key);
      const priority: 'Critical' | 'High' | 'Recommended' =
        gap.requirementType === 'Required' && gap.status === 'insufficient_information'
          ? 'Critical'
          : gap.requirementType === 'Required'
          ? 'High'
          : 'Recommended';
      orderedSkills.push({
        skill: gap.skill,
        priority,
        currentProficiency: gap.currentProficiency,
        targetProficiency: gap.targetProficiency,
        reason:
          gap.status === 'requires_improvement'
            ? `Advance from ${gap.currentProficiency} to ${gap.targetProficiency} for ${role.jobTitle}.`
            : `Core ${gap.requirementType.toLowerCase()} capability for ${role.jobTitle} (not yet verified on profile).`,
      });
    }
  };

  // Required skills first, then preferred skills (up to 8 focused phases)
  const requiredGaps = actionableGaps.filter((g) => g.requirementType === 'Required');
  const preferredGaps = actionableGaps.filter((g) => g.requirementType === 'Preferred').slice(0, 3);
  for (const g of [...requiredGaps, ...preferredGaps]) {
    addSkillWithPrereqs(g);
  }

  const resBySkill = new Map<string, LearningResource[]>();
  for (const r of resources) {
    const key = r.skill.toLowerCase();
    if (!resBySkill.has(key)) resBySkill.set(key, []);
    resBySkill.get(key)!.push(r);
  }

  let weekCursor = 1;
  const steps: RoadmapStep[] = orderedSkills.slice(0, 8).map((item, idx) => {
    const candidates = resBySkill.get(item.skill.toLowerCase()) || [];
    // Pick Beginner resource if not mentioned, Intermediate if improving
    const chosen =
      candidates.find((c) =>
        item.currentProficiency === 'Beginner'
          ? c.difficultyLevel === 'Intermediate'
          : c.difficultyLevel === 'Beginner'
      ) || candidates[0];

    const durationWeeks = chosen ? parseWeeks(chosen.duration) : 3;
    const startW = weekCursor;
    const endW = weekCursor + durationWeeks - 1;
    weekCursor = endW + 1;

    const resourceId = chosen?.resourceId || `SYN-${role.roleId}-${idx + 1}`;

    return {
      phase: idx + 1,
      weekRange: startW === endW ? `Week ${startW}` : `Weeks ${startW}–${endW}`,
      skill: item.skill,
      priority: item.priority,
      statusReason: item.reason,
      currentProficiency: item.currentProficiency,
      targetProficiency: item.targetProficiency,
      resourceId,
      courseName: chosen?.resourceName || `${item.skill} Core Curriculum & Documentation`,
      resourceType: chosen?.resourceType || 'Guide',
      estimatedDuration: chosen?.duration || `${durationWeeks} weeks`,
      difficulty: chosen?.difficultyLevel || (item.currentProficiency === 'Beginner' ? 'Intermediate' : 'Beginner'),
      practicalProject: getPracticalProjectForSkill(item.skill),
      resourceUrl: chosen?.resourceUrl || 'https://roadmap.sh/',
      completed: Boolean(progressMap[resourceId]),
    };
  });

  // Always add a final capstone phase if fewer than 8 steps
  const capstoneId = `CAPSTONE-${role.roleId}`;
  const capstoneStart = weekCursor;
  const capstoneEnd = weekCursor + 1;
  steps.push({
    phase: steps.length + 1,
    weekRange: `Weeks ${capstoneStart}–${capstoneEnd}`,
    skill: `${role.jobTitle} Capstone`,
    priority: 'High',
    statusReason: `Integrate ${role.requiredSkills.slice(0, 4).join(', ')} into an end-to-end portfolio artifact.`,
    currentProficiency: 'Portfolio Ready',
    targetProficiency: 'Intermediate',
    resourceId: capstoneId,
    courseName: `Build a Production-Grade ${role.jobTitle} Portfolio Project`,
    resourceType: 'Capstone Project',
    estimatedDuration: '2 weeks',
    difficulty: 'Intermediate',
    practicalProject: `Design, test, and deploy a real-world ${role.jobTitle} project demonstrating ${role.requiredSkills.join(', ')}, complete with architecture docs and live metrics.`,
    resourceUrl: 'https://github.com/',
    completed: Boolean(progressMap[capstoneId]),
  });

  const completedSteps = steps.filter((s) => s.completed).length;

  return {
    roleId: role.roleId,
    jobTitle: role.jobTitle,
    totalEstimatedWeeks: capstoneEnd,
    completedSteps,
    totalSteps: steps.length,
    steps,
  };
}

export function simulateWhatIfCareer(
  profile: StudentProfile,
  roles: JobRole[],
  targetRoleId: string,
  simulatedSkills: Array<{ skill: string; proficiency: ProficiencyLevel }>,
  weights: ScoringWeights = DEFAULT_WEIGHTS
): SimulationResult {
  const originalRecs = recommendCareers(profile, roles, weights);
  const targetOrig = originalRecs.find((r) => r.roleId === targetRoleId) || originalRecs[0];

  // Clone and merge simulated skills
  const augmentedSkills: StudentSkill[] = [...profile.skills];
  for (const sim of simulatedSkills) {
    const norm = normalizeSkillName(sim.skill);
    const canonical = norm ? norm.canonical : sim.skill;
    const idx = augmentedSkills.findIndex(
      (s) => (s.canonical || s.name).toLowerCase() === canonical.toLowerCase()
    );
    if (idx >= 0) {
      augmentedSkills[idx] = {
        ...augmentedSkills[idx],
        proficiency: sim.proficiency,
        evidence: 'Hypothetically upgraded in What-If Simulator',
      };
    } else {
      augmentedSkills.push({
        name: canonical,
        canonical,
        category: norm ? norm.category : 'Technical',
        proficiency: sim.proficiency,
        evidence: 'Hypothetically added in What-If Simulator',
      });
    }
  }

  const simulatedProfile: StudentProfile = {
    ...profile,
    skills: augmentedSkills,
  };

  const simulatedRecs = recommendCareers(simulatedProfile, roles, weights);
  const targetSim = simulatedRecs.find((r) => r.roleId === targetOrig.roleId)!;

  const origMatchedSet = new Set(
    [...targetOrig.requiredSkillsMatched, ...targetOrig.preferredSkillsMatched].map((s) => s.toLowerCase())
  );
  const newlyMatchedSkills = [
    ...targetSim.requiredSkillsMatched,
    ...targetSim.preferredSkillsMatched,
  ].filter((s) => !origMatchedSet.has(s.toLowerCase()));

  const remainingGaps = targetSim.skillGaps.filter((g) => g.status !== 'demonstrated');

  const allRolesComparison = simulatedRecs.slice(0, 6).map((simRec) => {
    const orig = originalRecs.find((o) => o.roleId === simRec.roleId)!;
    return {
      roleId: simRec.roleId,
      jobTitle: simRec.jobTitle,
      originalScore: orig.matchPercentage,
      simulatedScore: simRec.matchPercentage,
      delta: Math.round((simRec.matchPercentage - orig.matchPercentage) * 10) / 10,
    };
  });

  return {
    isHypothetical: true,
    disclaimer:
      'Hypothetical Simulation Notice: Projected compatibility scores recalculate CareerIQ’s weighted skill-alignment model assuming you acquire the selected skills. This is an educational planning estimate, not a guaranteed employment outcome.',
    targetRoleId: targetOrig.roleId,
    targetRoleTitle: targetOrig.jobTitle,
    addedSkills: simulatedSkills,
    originalCompatibility: targetOrig.matchPercentage,
    simulatedCompatibility: targetSim.matchPercentage,
    scoreDelta: Math.round((targetSim.matchPercentage - targetOrig.matchPercentage) * 10) / 10,
    newlyMatchedSkills,
    remainingGaps,
    allRolesComparison,
  };
}

export function calculateProfileCompletion(profile: StudentProfile): number {
  let score = 0;
  if (profile.name?.trim()) score += 10;
  if (profile.email?.trim()) score += 5;
  if (profile.education?.trim()) score += 15;
  if (profile.college?.trim()) score += 10;
  if (profile.skills?.length >= 1) score += 15;
  if (profile.skills?.length >= 4) score += 10;
  if (profile.projects?.length >= 1) score += 15;
  if (profile.certifications?.length >= 1) score += 5;
  if (profile.interests?.length >= 1) score += 10;
  if (profile.experience?.trim() && profile.experience.toLowerCase() !== 'none') score += 5;
  return Math.min(100, score);
}
