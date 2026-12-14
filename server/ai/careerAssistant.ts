import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  CareerRecommendation,
  JobRole,
  LearningResource,
  StudentProfile,
} from '../types.ts';
import {
  analyzeSkillGaps,
  generateLearningRoadmap,
  recommendCareers,
} from './recommendationEngine.ts';
import { getPracticalProjectForSkill } from './taxonomy.ts';

export interface AssistantResponse {
  reply: string;
  source: 'gemini' | 'local-engine';
  referencedRoles: string[];
  suggestedQuestions: string[];
}

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY' || key.length < 10) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function findMentionedRoles(message: string, roles: JobRole[]): JobRole[] {
  const lower = message.toLowerCase();
  const matched: JobRole[] = [];
  for (const role of roles) {
    const title = role.jobTitle.toLowerCase();
    const shortTerms = [title];
    if (title === 'data scientist') shortTerms.push('data science');
    if (title === 'ai engineer') shortTerms.push('ai engineering', 'artificial intelligence');
    if (title === 'machine learning engineer') shortTerms.push('ml engineer', 'machine learning');
    if (title === 'full stack developer') shortTerms.push('full-stack', 'fullstack');
    if (title === 'frontend developer') shortTerms.push('front-end', 'front end');
    if (title === 'backend developer') shortTerms.push('back-end', 'back end');
    if (title === 'cybersecurity analyst') shortTerms.push('cybersecurity', 'security analyst');
    if (title === 'ui/ux designer') shortTerms.push('ui/ux', 'ux designer', 'product designer');
    if (title === 'qa engineer') shortTerms.push('quality assurance', 'qa testing');

    if (shortTerms.some((t) => lower.includes(t))) {
      matched.push(role);
    }
  }
  return matched;
}

function generateLocalContextualReply(
  message: string,
  profile: StudentProfile,
  roles: JobRole[],
  resources: LearningResource[],
  recs: CareerRecommendation[]
): AssistantResponse {
  const q = message.toLowerCase();
  const top5 = recs.slice(0, 5);
  const topRole = top5[0];
  const mentionedRoles = findMentionedRoles(message, roles);

  const defaultSuggestions = [
    'Which career suits my profile best?',
    'What skills should I learn next?',
    'Compare Data Scientist and AI Engineer',
    'Which portfolio project should I build next?',
  ];

  // 1. Comparison query
  if ((q.includes('compare') || q.includes(' vs ') || q.includes('versus') || q.includes('difference')) && mentionedRoles.length >= 2) {
    const [r1, r2] = mentionedRoles;
    const rec1 = recs.find((r) => r.roleId === r1.roleId)!;
    const rec2 = recs.find((r) => r.roleId === r2.roleId)!;

    const reply = [
      `### ${r1.jobTitle} vs ${r2.jobTitle} (Based on Your Profile)`,
      '',
      `- **${r1.jobTitle}**: **${rec1.matchPercentage}% match** (Readiness: ${rec1.readinessScore}%)`,
      `  - Matched required skills: ${rec1.requiredSkillsMatched.join(', ') || 'None verified yet'}`,
      `  - Insufficient profile info: ${rec1.requiredSkillsUnverified.join(', ') || 'All core skills verified'}`,
      `- **${r2.jobTitle}**: **${rec2.matchPercentage}% match** (Readiness: ${rec2.readinessScore}%)`,
      `  - Matched required skills: ${rec2.requiredSkillsMatched.join(', ') || 'None verified yet'}`,
      `  - Insufficient profile info: ${rec2.requiredSkillsUnverified.join(', ') || 'All core skills verified'}`,
      '',
      `**Key Distinction:** ${r1.jobTitle} focuses on ${r1.description.toLowerCase()} Meanwhile, ${r2.jobTitle} emphasizes ${r2.description.toLowerCase()}`,
      '',
      `**Recommendation:** Right now **${rec1.matchPercentage >= rec2.matchPercentage ? r1.jobTitle : r2.jobTitle}** is your stronger immediate match by ${Math.abs(Math.round((rec1.matchPercentage - rec2.matchPercentage) * 10) / 10)} percentage points. Use the What-If Career Simulator to test how adding ${rec2.requiredSkillsUnverified.slice(0, 2).join(' and ') || 'advanced skills'} shifts both scores.`,
    ].join('\n');

    return {
      reply,
      source: 'local-engine',
      referencedRoles: [r1.jobTitle, r2.jobTitle],
      suggestedQuestions: [
        `Generate a roadmap for ${r1.jobTitle}`,
        `Which project helps me stand out for ${r2.jobTitle}?`,
        'How can I improve my profile completion?',
      ],
    };
  }

  // 2. "How do I become X?"
  if ((q.includes('how do i become') || q.includes('how to become') || q.includes('roadmap') || q.includes('path to')) && mentionedRoles.length >= 1) {
    const targetRole = mentionedRoles[0];
    const targetRec = recs.find((r) => r.roleId === targetRole.roleId)!;
    const roadmap = generateLearningRoadmap(profile, targetRole, resources);

    const stepLines = roadmap.steps.slice(0, 5).map(
      (s) =>
        `${s.phase}. **${s.skill}** (${s.weekRange} · ${s.priority} priority) — *${s.courseName}* (${s.estimatedDuration})`
    );

    const reply = [
      `### Pathway to ${targetRole.jobTitle} (Current Match: ${targetRec.matchPercentage}%)`,
      '',
      `**Already Demonstrated:** ${targetRec.requiredSkillsMatched.join(', ') || 'No core skills verified yet on your profile.'}`,
      `**Unverified / Needs Growth:** ${[...targetRec.requiredSkillsNeedingImprovement, ...targetRec.requiredSkillsUnverified].join(', ') || 'Core requirements met!'}`,
      '',
      `**Recommended Next Phases (~${roadmap.totalEstimatedWeeks} weeks total):**`,
      ...stepLines,
      '',
      `Note: Unmentioned skills are marked as *insufficient information*—if you already know any of them, add them in Profile Builder to immediately update your match score.`,
    ].join('\n');

    return {
      reply,
      source: 'local-engine',
      referencedRoles: [targetRole.jobTitle],
      suggestedQuestions: [
        `Which project should I build for ${targetRole.jobTitle}?`,
        'Why is my compatibility score at this level?',
        'Which other careers match my current skills?',
      ],
    };
  }

  // 3. Why is compatibility low?
  if (q.includes('low') || q.includes('why') || q.includes('explain')) {
    const target = mentionedRoles[0]
      ? recs.find((r) => r.roleId === mentionedRoles[0].roleId)!
      : topRole;
    const reply = [
      `### Compatibility Breakdown for ${target.jobTitle} (${target.matchPercentage}%)`,
      '',
      `CareerIQ computes compatibility transparently across four weighted signals:`,
      `- **Required Skill Match (60% weight):** ${target.breakdown.requiredSkillScore}% (${target.requiredSkillsMatched.length}/${target.requiredSkillsMatched.length + target.requiredSkillsUnverified.length} required skills documented)`,
      `- **Preferred Skill Match (20% weight):** ${target.breakdown.preferredSkillScore}% (${target.preferredSkillsMatched.length} preferred skills matched)`,
      `- **Education Fit (10% weight):** ${target.breakdown.educationScore}% — ${target.educationCompatibility.reason}`,
      `- **Projects & Interests (10% weight):** ${target.breakdown.projectInterestScore}% (TF-IDF semantic cosine: ${target.breakdown.tfidfCosineScore}%)`,
      '',
      `**Fastest Ways to Raise Your Score:**`,
      target.requiredSkillsUnverified.length > 0
        ? `1. Document or learn high-weight required skills currently lacking profile evidence: **${target.requiredSkillsUnverified.slice(0, 3).join(', ')}**.`
        : `1. You already cover core required skills—focus on preferred tools: **${target.preferredSkillsUnverified.slice(0, 3).join(', ')}**.`,
      target.requiredSkillsNeedingImprovement.length > 0
        ? `2. Level up **${target.requiredSkillsNeedingImprovement.join(', ')}** from Beginner to Intermediate with a portfolio project.`
        : `2. Add concrete project descriptions tagging the exact technologies you used so the engine credits your hands-on experience.`,
    ].join('\n');

    return {
      reply,
      source: 'local-engine',
      referencedRoles: [target.jobTitle],
      suggestedQuestions: defaultSuggestions,
    };
  }

  // 4. Which project should I build?
  if (q.includes('project') || q.includes('portfolio') || q.includes('build')) {
    const targetRole = mentionedRoles[0] || roles.find((r) => r.roleId === topRole.roleId)!;
    const { skillGaps } = analyzeSkillGaps(profile, targetRole);
    const focusSkills = skillGaps
      .filter((g) => g.status !== 'demonstrated' && g.requirementType === 'Required')
      .slice(0, 3);

    const projectIdeas =
      focusSkills.length > 0
        ? focusSkills.map(
            (g, i) => `${i + 1}. **${g.skill} Focus:** ${getPracticalProjectForSkill(g.skill)}`
          )
        : targetRole.preferredSkills
            .slice(0, 3)
            .map((sk, i) => `${i + 1}. **${sk} Capstone:** ${getPracticalProjectForSkill(sk)}`);

    const reply = [
      `### High-Impact Portfolio Projects for ${targetRole.jobTitle}`,
      '',
      `Building verifiable projects directly strengthens both your skill proficiency and CareerIQ’s project-relevance score:`,
      ...projectIdeas,
      '',
      `Once built, add the project and its tech stack to your **Profile Builder** to see your readiness score update immediately.`,
    ].join('\n');

    return {
      reply,
      source: 'local-engine',
      referencedRoles: [targetRole.jobTitle],
      suggestedQuestions: [
        `How do I become a ${targetRole.jobTitle}?`,
        'What skills should I learn next?',
        'How can I improve my profile?',
      ],
    };
  }

  // 5. What skills should I learn next / improve profile
  if (q.includes('next') || q.includes('learn') || q.includes('improve') || q.includes('gap')) {
    const targetRole = mentionedRoles[0] || roles.find((r) => r.roleId === topRole.roleId)!;
    const { skillGaps, readinessScore } = analyzeSkillGaps(profile, targetRole);
    const priorityGaps = skillGaps
      .filter((g) => g.status !== 'demonstrated')
      .slice(0, 4);

    const lines = priorityGaps.map((g, i) => {
      const res = resources.find((r) => r.skill.toLowerCase() === g.skill.toLowerCase());
      const statusLabel =
        g.status === 'requires_improvement'
          ? `Improve from ${g.currentProficiency} → ${g.targetProficiency}`
          : 'Unverified on profile (high priority if new)';
      return `${i + 1}. **${g.skill}** (${g.requirementType}) — ${statusLabel}${
        res ? `. Recommended: *${res.resourceName}* (${res.duration}).` : '.'
      }`;
    });

    const reply = [
      `### Priority Next Steps for ${targetRole.jobTitle} (Readiness: ${readinessScore}%)`,
      '',
      ...lines,
      '',
      `Remember: CareerIQ never assumes you lack an unlisted skill. If you already use any of these tools in coursework or internships, add them in **Profile Builder** first.`,
    ].join('\n');

    return {
      reply,
      source: 'local-engine',
      referencedRoles: [targetRole.jobTitle],
      suggestedQuestions: [
        'Which career suits my profile best?',
        'Compare my top two career matches',
        'Which project should I build next?',
      ],
    };
  }

  // 6. Default: Best career matches overview
  const topLines = top5.map(
    (r, idx) =>
      `${idx + 1}. **${r.jobTitle}** — **${r.matchPercentage}% match** (Readiness: ${r.readinessScore}% · Matched: ${
        r.requiredSkillsMatched.slice(0, 4).join(', ') || 'Education/Interests baseline'
      })`
  );

  const reply = [
    `### Top Career Recommendations for ${profile.name || 'Your Profile'}`,
    '',
    `Based on your **${profile.skills.length} documented skill(s)** (${profile.skills
      .slice(0, 6)
      .map((s) => s.canonical)
      .join(', ') || 'none listed yet'}), education (**${profile.education || 'not specified'}**), and **${
      profile.projects.length
    } project(s)**:`,
    '',
    ...topLines,
    '',
    `**Strongest Immediate Fit:** **${topRole.jobTitle}** (${topRole.matchPercentage}%). ${topRole.explanation}`,
  ].join('\n');

  return {
    reply,
    source: 'local-engine',
    referencedRoles: top5.map((r) => r.jobTitle),
    suggestedQuestions: [
      `How do I become a ${top5[1]?.jobTitle || 'Data Scientist'}?`,
      `Compare ${top5[0]?.jobTitle || 'Python Developer'} and ${top5[1]?.jobTitle || 'Data Analyst'}`,
      'What skills should I learn next?',
      'Which project should I build next?',
    ],
  };
}

export async function askCareerAssistant(
  message: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }>,
  profile: StudentProfile,
  roles: JobRole[],
  resources: LearningResource[]
): Promise<AssistantResponse> {
  const recs = recommendCareers(profile, roles);
  const top5 = recs.slice(0, 5);
  const ai = getGeminiClient();

  if (!ai) {
    return generateLocalContextualReply(message, profile, roles, resources, recs);
  }

  try {
    const contextSummary = {
      student: {
        name: profile.name,
        education: profile.education,
        college: profile.college,
        graduationYear: profile.graduationYear,
        skills: profile.skills.map((s) => `${s.canonical} (${s.proficiency})`),
        softSkills: profile.softSkills,
        projects: profile.projects.map((p) => `${p.title} [${p.technologies.join(', ')}]`),
        certifications: profile.certifications,
        experience: profile.experience,
        interests: profile.interests,
      },
      topRecommendations: top5.map((r) => ({
        jobTitle: r.jobTitle,
        matchPercentage: r.matchPercentage,
        readinessScore: r.readinessScore,
        matchedRequired: r.requiredSkillsMatched,
        unverifiedRequired: r.requiredSkillsUnverified,
        needsImprovement: r.requiredSkillsNeedingImprovement,
        matchedPreferred: r.preferredSkillsMatched,
        breakdown: r.breakdown,
      })),
      availableResourcesSample: resources.slice(0, 45).map((r) => ({
        skill: r.skill,
        name: r.resourceName,
        duration: r.duration,
        difficulty: r.difficultyLevel,
      })),
    };

    const systemInstruction = [
      'You are CareerIQ Assistant, an evidence-based AI career counselor for university students.',
      'STRICT RULES:',
      '1. Ground every recommendation strictly in the provided JSON context (student profile, calculated match percentages, skill gaps, and learning resources).',
      '2. NEVER fabricate skills the student did not list, and NEVER invent compatibility percentages different from the computed values.',
      '3. CRITICAL PRINCIPLE: Missing or unmentioned skills in a profile mean "insufficient information" — NEVER label unmentioned skills as "missing" or "deficient" or proof the student lacks them.',
      '4. Keep responses concise, structured with clean Markdown headings/bullets, practical, and directly actionable (150-300 words).',
      '',
      `STUDENT & ENGINE CONTEXT JSON:\n${JSON.stringify(contextSummary)}`,
    ].join('\n');

    const conversationLines = history
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'Student' : 'CareerIQ Assistant'}: ${m.content}`)
      .join('\n');

    const prompt = conversationLines
      ? `${conversationLines}\nStudent: ${message}`
      : message;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });

    const text = response.text?.trim();
    if (!text) {
      return generateLocalContextualReply(message, profile, roles, resources, recs);
    }

    const mentioned = findMentionedRoles(`${message} ${text}`, roles).map((r) => r.jobTitle);
    return {
      reply: text,
      source: 'gemini',
      referencedRoles: mentioned.length > 0 ? mentioned : top5.slice(0, 2).map((r) => r.jobTitle),
      suggestedQuestions: [
        `How do I become a ${top5[1]?.jobTitle || 'Data Scientist'}?`,
        `Compare ${top5[0]?.jobTitle || 'Python Developer'} and ${top5[2]?.jobTitle || 'AI Engineer'}`,
        'Which portfolio project would boost my readiness most?',
        'Explain my skill gaps and next 4-week plan',
      ],
    };
  } catch (err) {
    // Graceful fallback to local deterministic contextual assistant if external API is unreachable/quota-limited
    console.warn('Gemini assistant fallback triggered:', err instanceof Error ? err.message : err);
    return generateLocalContextualReply(message, profile, roles, resources, recs);
  }
}
