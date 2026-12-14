import zlib from 'node:zlib';
import type { ProficiencyLevel, StudentProject, StudentSkill } from '../types.ts';
import { SKILL_TAXONOMY, type TaxonomyEntry } from './taxonomy.ts';

export interface ExtractionOutput {
  education: string;
  college: string;
  graduationYear: number | null;
  skills: StudentSkill[];
  softSkills: string[];
  projects: StudentProject[];
  certifications: string[];
  experience: string;
  interests: string[];
  unrecognizedTerms: string[];
  extractionNotes: string[];
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function buildTermRegex(term: string): RegExp {
  const escaped = escapeRegExp(term);
  // Special handling for symbols like C++, C#, Node.js, CI/CD, TCP/IP
  const startsWord = /^[a-z0-9]/i.test(term);
  const endsWord = /[a-z0-9]$/i.test(term);
  const prefix = startsWord ? '(?<![a-z0-9_+#.])' : '(?<![a-z0-9_])';
  const suffix = endsWord ? '(?![a-z0-9_+#])' : '(?![a-z0-9_])';
  return new RegExp(`${prefix}${escaped}${suffix}`, 'gi');
}

// Precompute sorted synonym patterns (longest first so "Machine Learning" matches before "ML" or "C++" before "C")
interface PatternRule {
  term: string;
  regex: RegExp;
  entry: TaxonomyEntry;
}

const PATTERN_RULES: PatternRule[] = [];
for (const entry of SKILL_TAXONOMY) {
  const allTerms = Array.from(new Set([entry.canonical, ...entry.synonyms]));
  for (const term of allTerms) {
    // Avoid ultra-ambiguous 1-letter "c" matching casually unless phrased explicitly
    if (term.toLowerCase() === 'c') {
      PATTERN_RULES.push({
        term: 'C',
        regex: /(?<![a-z0-9_+#./-])C(?=\s*(?:,|\/|&|\band\b|programming|language|\)|\s+and\s+C\+\+|\s+firmware))/g,
        entry,
      });
      continue;
    }
    // Avoid matching standalone "py" or "js" inside words, and require word boundaries
    PATTERN_RULES.push({
      term,
      regex: buildTermRegex(term),
      entry,
    });
  }
}
PATTERN_RULES.sort((a, b) => b.term.length - a.term.length);

const NEGATION_PATTERN =
  /\b(no experience|never used|don't know|do not know|haven't learned|have not learned|not familiar|lack|without|no knowledge of|zero experience)\b/i;

const ADVANCED_EVIDENCE =
  /\b(advanced|expert|proficient|strong command|mastered|3\+?\s*years|2\+?\s*years|extensive experience|deep expertise|production experience|senior)\b/i;

const BEGINNER_EVIDENCE =
  /\b(beginner|basic|basics of|learning|currently learning|familiar with|introductory|started|novice|elementary|fundamental)\b/i;

const INTERMEDIATE_EVIDENCE =
  /\b(intermediate|hands-on|developed|built|implemented|experience in|worked with|comfortable with|solid|projects? using|proficient)\b/i;

function detectProficiencyFromContext(sentence: string, matchIndex: number): {
  proficiency: ProficiencyLevel;
  evidence: string;
} {
  const start = Math.max(0, matchIndex - 55);
  const end = Math.min(sentence.length, matchIndex + 65);
  const snippet = sentence.slice(start, end).trim();

  if (ADVANCED_EVIDENCE.test(snippet)) {
    return { proficiency: 'Advanced', evidence: `Evidenced as advanced in: "${snippet}"` };
  }
  if (BEGINNER_EVIDENCE.test(snippet)) {
    return { proficiency: 'Beginner', evidence: `Evidenced as beginner in: "${snippet}"` };
  }
  if (INTERMEDIATE_EVIDENCE.test(snippet)) {
    return { proficiency: 'Intermediate', evidence: `Evidenced via practical usage in: "${snippet}"` };
  }
  return { proficiency: 'Intermediate', evidence: `Explicitly mentioned in: "${snippet}"` };
}

function isNegatedNear(sentence: string, matchIndex: number): boolean {
  const preceding = sentence.slice(Math.max(0, matchIndex - 45), matchIndex);
  // Stop negation window at clause separators
  const lastClause = preceding.split(/[,;.!?]|\bbut\b|\bhowever\b/i).pop() || '';
  return NEGATION_PATTERN.test(lastClause);
}

const EDUCATION_PATTERNS: Array<{ regex: RegExp; label: string }> = [
  { regex: /\b(b\.?\s*tech|bachelor of technology)\s*(in\s*)?(cse|computer science|cs)\b/i, label: 'B.Tech CSE' },
  { regex: /\b(b\.?\s*tech|bachelor of technology)\s*(in\s*)?(it|information technology)\b/i, label: 'B.Tech IT' },
  { regex: /\b(b\.?\s*tech|bachelor of technology)\s*(in\s*)?(ece|electronics)\b/i, label: 'B.Tech ECE' },
  { regex: /\b(b\.?\s*tech|bachelor of technology)\s*(in\s*)?(eee|electrical)\b/i, label: 'B.Tech EEE' },
  { regex: /\b(b\.?\s*tech|bachelor of technology)\s*(in\s*)?(mechanical|mech)\b/i, label: 'B.Tech Mechanical' },
  { regex: /\b(b\.?\s*e\.?|bachelor of engineering)\s*(in\s*)?(cse|computer science)\b/i, label: 'B.Tech CSE' },
  { regex: /\b(m\.?\s*sc|master of science)\s*(in\s*)?(data science)\b/i, label: 'M.Sc Data Science' },
  { regex: /\b(m\.?\s*tech|master of technology)\s*(in\s*)?(ai|artificial intelligence|cse|computer science)\b/i, label: 'M.Tech AI' },
  { regex: /\b(b\.?\s*sc|bachelor of science)\s*(in\s*)?(computer science|cs)\b/i, label: 'B.Sc Computer Science' },
  { regex: /\b(b\.?\s*sc|bachelor of science)\s*(in\s*)?(statistics)\b/i, label: 'B.Sc Statistics' },
  { regex: /\b(b\.?\s*sc|bachelor of science)\s*(in\s*)?(mathematics|math)\b/i, label: 'B.Sc Mathematics' },
  { regex: /\b(mca|master of computer applications)\b/i, label: 'MCA' },
  { regex: /\b(bca|bachelor of computer applications)\b/i, label: 'BCA' },
  { regex: /\b(b\.?\s*des|bachelor of design)\b/i, label: 'B.Des' },
  { regex: /\b(mba|master of business administration)\b/i, label: 'MBA' },
  { regex: /\b(bba|bachelor of business administration)\b/i, label: 'BBA' },
  { regex: /\b(b\.?\s*com|bachelor of commerce)\b/i, label: 'B.Com' },
  { regex: /\b(b\.?\s*tech|bachelor of technology)\b/i, label: 'B.Tech Engineering' },
];

const KNOWN_CAREER_INTERESTS = [
  'Data Scientist',
  'Data Analyst',
  'Machine Learning Engineer',
  'AI Engineer',
  'Python Developer',
  'Java Developer',
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Cybersecurity Analyst',
  'Cloud Engineer',
  'DevOps Engineer',
  'Software Engineer',
  'Mobile App Developer',
  'UI/UX Designer',
  'Database Administrator',
  'Business Analyst',
  'Network Engineer',
  'Embedded Systems Engineer',
  'QA Engineer',
];

const INTEREST_SYNONYMS: Array<{ regex: RegExp; role: string }> = [
  { regex: /\b(data scientist|data science)\b/i, role: 'Data Scientist' },
  { regex: /\b(data analyst|data analytics)\b/i, role: 'Data Analyst' },
  { regex: /\b(machine learning engineer|ml engineer)\b/i, role: 'Machine Learning Engineer' },
  { regex: /\b(ai engineer|artificial intelligence engineer|generative ai)\b/i, role: 'AI Engineer' },
  { regex: /\b(python developer|python engineer)\b/i, role: 'Python Developer' },
  { regex: /\b(java developer|java engineer)\b/i, role: 'Java Developer' },
  { regex: /\b(full[\s-]?stack developer|full[\s-]?stack engineer)\b/i, role: 'Full Stack Developer' },
  { regex: /\b(front[\s-]?end developer|front[\s-]?end engineer)\b/i, role: 'Frontend Developer' },
  { regex: /\b(back[\s-]?end developer|back[\s-]?end engineer)\b/i, role: 'Backend Developer' },
  { regex: /\b(cyber\s?security analyst|security engineer|infosec)\b/i, role: 'Cybersecurity Analyst' },
  { regex: /\b(cloud engineer|cloud architect)\b/i, role: 'Cloud Engineer' },
  { regex: /\b(devops engineer|site reliability|sre)\b/i, role: 'DevOps Engineer' },
  { regex: /\b(software engineer|software developer|sde)\b/i, role: 'Software Engineer' },
  { regex: /\b(mobile app developer|android developer|ios developer|flutter developer)\b/i, role: 'Mobile App Developer' },
  { regex: /\b(ui\/ux designer|ux designer|product designer)\b/i, role: 'UI/UX Designer' },
  { regex: /\b(database administrator|dba)\b/i, role: 'Database Administrator' },
  { regex: /\b(business analyst|product analyst)\b/i, role: 'Business Analyst' },
  { regex: /\b(network engineer|networking specialist)\b/i, role: 'Network Engineer' },
  { regex: /\b(embedded systems? engineer|firmware engineer|iot engineer)\b/i, role: 'Embedded Systems Engineer' },
  { regex: /\b(qa engineer|quality assurance|test engineer|sdet)\b/i, role: 'QA Engineer' },
];

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

const FUZZY_CANDIDATES: Array<{ term: string; entry: TaxonomyEntry; wordCount: number }> = [];
for (const entry of SKILL_TAXONOMY) {
  const terms = Array.from(new Set([entry.canonical, ...entry.synonyms]));
  for (const t of terms) {
    const lower = t.toLowerCase();
    if (lower.length >= 6) {
      FUZZY_CANDIDATES.push({
        term: lower,
        entry,
        wordCount: lower.split(/\s+/).length,
      });
    }
  }
}

const FUZZY_COMMON_STOPWORDS = new Set([
  'system',
  'systems',
  'student',
  'students',
  'management',
  'science',
  'college',
  'university',
  'project',
  'projects',
  'company',
  'service',
  'services',
  'process',
  'product',
  'platform',
  'program',
  'programming',
  'network',
  'model',
  'models',
  'course',
  'courses',
  'script',
  'scripts',
  'server',
  'client',
  'design',
  'report',
  'cloud',
  'table',
  'tables',
  'mobile',
  'testing',
  'security',
  'learning',
  'analysis',
  'analyst',
  'engineer',
  'engineering',
  'developer',
  'developed',
  'completed',
  'experience',
  'training',
  'working',
  'building',
  'creating',
  'interested',
  'exploring',
  'technology',
  'application',
  'software',
  'database',
  'website',
  'portal',
  'certificate',
  'certification',
]);

function isAdjacentTransposition(a: string, b: string): boolean {
  if (a.length !== b.length || a.length < 5) return false;
  const diffs: number[] = [];
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      diffs.push(i);
      if (diffs.length > 2) return false;
    }
  }
  if (diffs.length !== 2) return false;
  const [i, j] = diffs;
  return j === i + 1 && a[i] === b[j] && a[j] === b[i];
}

const KNOWN_UNMAPPED_TECH_PATTERNS: Array<{ regex: RegExp; label: string }> = [
  { regex: /\b(autocad|solidworks|cad)\b/i, label: 'CAD' },
  { regex: /\bmatlab\b/i, label: 'MATLAB' },
  { regex: /\b(ruby on rails|ruby)\b/i, label: 'Ruby' },
  { regex: /\b(golang)\b/i, label: 'Go (Golang)' },
  { regex: /\brust\b/i, label: 'Rust' },
  { regex: /\bscala\b/i, label: 'Scala' },
  { regex: /\b(unity3d|unity)\b/i, label: 'Unity' },
  { regex: /\bunreal engine\b/i, label: 'Unreal Engine' },
  { regex: /\b(apache spark|pyspark|spark)\b/i, label: 'Apache Spark' },
  { regex: /\b(hadoop)\b/i, label: 'Hadoop' },
  { regex: /\bandroid\b/i, label: 'Android' },
];

const AMBIGUOUS_INPUT_PATTERN =
  /\b(exploring|not sure|unsure|some coding|some programming|interested in tech|interested in technology|anything in it|general tech|want a tech job)\b/i;

/**
 * Deterministic, evidence-grounded NLP profile & skill extraction engine.
 * Normalizes synonyms and minor spelling variants without fabricating unmentioned skills.
 */
export function extractProfileFromText(rawText: string): ExtractionOutput {
  const text = rawText.replace(/\r\n/g, '\n').trim();
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const skillMap = new Map<string, StudentSkill>();
  const extractionNotes: string[] = [];
  const fuzzyNotes = new Set<string>();

  for (const sentence of sentences) {
    // 1. Exact & synonym taxonomy extraction
    for (const rule of PATTERN_RULES) {
      rule.regex.lastIndex = 0;
      const match = rule.regex.exec(sentence);
      if (!match) continue;

      if (isNegatedNear(sentence, match.index)) {
        extractionNotes.push(
          `Excluded "${rule.entry.canonical}" because it appeared in a negated context.`
        );
        continue;
      }

      const key = rule.entry.canonical.toLowerCase();
      const { proficiency, evidence } = detectProficiencyFromContext(sentence, match.index);

      if (!skillMap.has(key)) {
        skillMap.set(key, {
          name: rule.entry.canonical,
          canonical: rule.entry.canonical,
          category: rule.entry.category,
          proficiency,
          evidence,
        });
      } else {
        const existing = skillMap.get(key)!;
        const rank: Record<ProficiencyLevel, number> = { Beginner: 1, Intermediate: 2, Advanced: 3 };
        if (rank[proficiency] > rank[existing.proficiency]) {
          existing.proficiency = proficiency;
          existing.evidence = evidence;
        }
      }
    }

    // 2. Bounded fuzzy spelling normalization (handles minor typos like "Pyhton", "Javasript", "Postgress", "Machin Learning")
    const tokenMatches = Array.from(sentence.matchAll(/[A-Za-z][A-Za-z0-9+#.-]{4,}/g));
    const checkFuzzyPhrase = (phrase: string, startIdx: number, wordCount: number) => {
      const lower = phrase.toLowerCase();
      if (wordCount === 1 && FUZZY_COMMON_STOPWORDS.has(lower)) return;
      for (const cand of FUZZY_CANDIDATES) {
        if (cand.wordCount !== wordCount) continue;
        const key = cand.entry.canonical.toLowerCase();
        if (skillMap.has(key)) continue;
        if (lower[0] !== cand.term[0]) continue;
        const lenDiff = Math.abs(lower.length - cand.term.length);
        const maxDist = wordCount > 1 ? 2 : 1;
        if (lenDiff > maxDist) continue;

        const isSwap = wordCount === 1 && lower.length >= 6 && isAdjacentTransposition(lower, cand.term);
        const dist = isSwap ? 2 : levenshtein(lower, cand.term);
        const similarity = 1 - dist / Math.max(lower.length, cand.term.length);

        const isValidSingleWordMatch =
          wordCount === 1 &&
          (isSwap || (lower.length >= 8 && cand.term.length >= 8 && dist === 1 && similarity >= 0.85));
        const isValidMultiWordMatch =
          wordCount > 1 && lower.length >= 11 && cand.term.length >= 11 && dist > 0 && dist <= 2 && similarity >= 0.85;

        if (isValidSingleWordMatch || isValidMultiWordMatch) {
          if (isNegatedNear(sentence, startIdx)) {
            extractionNotes.push(
              `Excluded "${cand.entry.canonical}" (spelled "${phrase}") because it appeared in a negated context.`
            );
            continue;
          }
          const { proficiency } = detectProficiencyFromContext(sentence, startIdx);
          skillMap.set(key, {
            name: cand.entry.canonical,
            canonical: cand.entry.canonical,
            category: cand.entry.category,
            proficiency,
            evidence: `Normalized spelling variant "${phrase}" → "${cand.entry.canonical}" in: "${sentence.slice(0, 110)}"`,
          });
          fuzzyNotes.add(`Normalized "${phrase}" to "${cand.entry.canonical}".`);
        }
      }
    };

    for (let i = 0; i < tokenMatches.length; i++) {
      const tok = tokenMatches[i];
      if (tok.index === undefined) continue;
      checkFuzzyPhrase(tok[0], tok.index, 1);
      if (i + 1 < tokenMatches.length) {
        const nextTok = tokenMatches[i + 1];
        if (nextTok.index !== undefined && nextTok.index - (tok.index + tok[0].length) <= 2) {
          checkFuzzyPhrase(`${tok[0]} ${nextTok[0]}`, tok.index, 2);
        }
      }
    }
  }

  for (const note of fuzzyNotes) {
    extractionNotes.push(note);
  }

  const allSkills = Array.from(skillMap.values());
  const softSkills = allSkills.filter((s) => s.category === 'Soft Skill').map((s) => s.canonical);

  // Detect explicit but unmapped technical terms without fabricating taxonomy matches
  const unrecognizedTerms: string[] = [];
  for (const item of KNOWN_UNMAPPED_TECH_PATTERNS) {
    if (item.regex.test(text) && !skillMap.has(item.label.toLowerCase())) {
      unrecognizedTerms.push(item.label);
    }
  }

  // Extract education
  let education = '';
  for (const ep of EDUCATION_PATTERNS) {
    if (ep.regex.test(text)) {
      education = ep.label;
      break;
    }
  }

  // Extract college/university
  let college = '';
  const collegeMatch = text.match(
    /(?:at|from|studying at|college[:\s]+|university[:\s]+)([A-Z][A-Za-z0-9&\s.-]{3,60}?(?:University|Institute|College|Academy|School of [A-Za-z\s]+))/
  );
  if (collegeMatch) {
    college = collegeMatch[1].trim();
  }

  // Extract graduation year
  let graduationYear: number | null = null;
  const gradMatch = text.match(/\b(?:graduat\w*|class of|batch of|expected)?\s*(202[3-9]|203[0-2])\b/i);
  if (gradMatch) {
    graduationYear = Number(gradMatch[1]);
  }

  // Extract projects (cleanly stops before conjunction clauses like "and completed...", "and earned...", "and want...")
  const projects: StudentProject[] = [];
  const seenProjects = new Set<string>();
  const projectTrigger =
    /\b(?:developed|built|created|designed|implemented|project[:\s-]+)\s+(?:a|an|the)?\s*([^.,;\n]{4,120})/gi;
  let pm: RegExpExecArray | null;
  while ((pm = projectTrigger.exec(text)) !== null) {
    const clause = pm[1]
      .split(/\b(?:and\s+(?:completed|earned|received|finished|want|am|have|got)|while\s+|which\s+earned)\b/i)[0]
      .trim();
    const rawTitle = clause.replace(/\s+(?:using|with|in|for)\s+.*$/i, '').trim();
    if (rawTitle.length < 4 || /^(my|our|skills|certification|course|experience)/i.test(rawTitle)) continue;
    const norm = rawTitle.toLowerCase();
    if (seenProjects.has(norm)) continue;
    seenProjects.add(norm);

    const fullClause = `${pm[0].split(/\b(?:and\s+(?:completed|earned|received|finished|want|am|have|got))\b/i)[0]}`.trim();
    const techs: string[] = [];
    for (const sk of allSkills) {
      if (sk.category !== 'Soft Skill' && buildTermRegex(sk.canonical).test(fullClause)) {
        techs.push(sk.canonical);
      }
    }

    projects.push({
      title: rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1),
      description: fullClause,
      technologies: techs,
      type: /\b(academic|college|university|capstone|course)\b/i.test(fullClause) ? 'Academic' : 'Personal',
    });
  }

  // Extract certifications (greedy up to certification/certificate/specialization/bootcamp/course keyword or clause boundary)
  const certifications: string[] = [];
  const seenCerts = new Set<string>();
  const certRegex =
    /\b(?:completed|earned|obtained|certified in|certification in|certificate in|certificate[:\s-]+)\s*(?:a|an|the)?\s*([^.,;\n]{3,90})/gi;
  let cm: RegExpExecArray | null;
  while ((cm = certRegex.exec(text)) !== null) {
    const rawSegment = cm[1]
      .split(/\b(?:and\s+(?:developed|built|created|want|am|know)|from\s+my\s+college)\b/i)[0]
      .trim();
    const certKeywordMatch = rawSegment.match(
      /^(.{2,80}?\b(?:certification|certificate|specialization|bootcamp|credential|course|nanodegree|diploma))\b/i
    );
    const candidate = certKeywordMatch ? certKeywordMatch[1].trim() : rawSegment;
    if (
      candidate.length >= 4 &&
      /(certif|course|specializ|bootcamp|credential|nanodegree|aws|google|meta|oracle|cisco|coursera|ibm|deeplearning|comptia|istqb)/i.test(
        `${cm[0]} ${candidate}`
      )
    ) {
      const key = candidate.toLowerCase();
      if (!seenCerts.has(key)) {
        seenCerts.add(key);
        certifications.push(candidate.charAt(0).toUpperCase() + candidate.slice(1));
      }
    }
  }

  // Extract internships / work experience
  const expMatches: string[] = [];
  for (const s of sentences) {
    if (/\b(intern|internship|worked at|experience at|trainee|freelance|software developer at)\b/i.test(s)) {
      expMatches.push(s);
    }
  }
  const experience = expMatches.slice(0, 2).join(' ');

  // Extract career interests
  const interests: string[] = [];
  const interestSet = new Set<string>();
  for (const syn of INTEREST_SYNONYMS) {
    if (syn.regex.test(text) && !interestSet.has(syn.role)) {
      interestSet.add(syn.role);
      interests.push(syn.role);
    }
  }
  for (const role of KNOWN_CAREER_INTERESTS) {
    if (buildTermRegex(role).test(text) && !interestSet.has(role)) {
      interestSet.add(role);
      interests.push(role);
    }
  }

  if (allSkills.length === 0) {
    extractionNotes.push(
      'No verified skills were explicitly identified in the provided text. CareerIQ never guesses or fabricates unmentioned skills.'
    );
  } else {
    extractionNotes.push(
      `Extracted ${allSkills.length} explicitly supported skill(s) using taxonomy & spelling normalization without inferring unsupported skills.`
    );
  }

  if (AMBIGUOUS_INPUT_PATTERN.test(text) || (!education && interests.length === 0)) {
    extractionNotes.push(
      'Some details appear broad or incomplete—review and add specific coursework, tools, or target career interests before saving for sharper recommendations.'
    );
  }

  if (unrecognizedTerms.length > 0) {
    extractionNotes.push(
      `Additional specialized domain term(s) noted outside the core IT taxonomy: ${unrecognizedTerms.join(', ')}.`
    );
  }

  return {
    education,
    college,
    graduationYear,
    skills: allSkills,
    softSkills,
    projects: projects.slice(0, 8),
    certifications: certifications.slice(0, 8),
    experience,
    interests: interests.slice(0, 5),
    unrecognizedTerms,
    extractionNotes,
  };
}

/**
 * Pure TypeScript PDF text extractor using Node's built-in zlib.
 * Extracts text from uncompressed and FlateDecode PDF content streams (Tj / TJ operators)
 * with graceful fallback for plain-text or non-standard PDFs.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const latin1 = buffer.toString('latin1');
  if (!latin1.includes('%PDF')) {
    // Plain text / markdown resume uploaded
    return buffer.toString('utf-8');
  }

  const collectedChunks: string[] = [];

  const extractOperatorsFromStream = (streamText: string) => {
    // Extract literal strings in Tj: (Hello World) Tj
    const tjRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
    let m: RegExpExecArray | null;
    while ((m = tjRegex.exec(streamText)) !== null) {
      collectedChunks.push(unescapePdfString(m[1]));
    }

    // Extract arrays in TJ: [(Hello) -20 ( World)] TJ
    const tjArrayRegex = /\[((?:[^\]\\]|\\.)*?)\]\s*TJ/g;
    while ((m = tjArrayRegex.exec(streamText)) !== null) {
      const inner = m[1];
      const strRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)/g;
      let sm: RegExpExecArray | null;
      const lineParts: string[] = [];
      while ((sm = strRegex.exec(inner)) !== null) {
        lineParts.push(unescapePdfString(sm[1]));
      }
      if (lineParts.length > 0) {
        collectedChunks.push(lineParts.join(''));
      }
    }
  };

  // Scan stream ... endstream blocks
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\n?endstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(latin1)) !== null) {
    const rawStream = Buffer.from(match[1], 'latin1');
    let decoded = '';
    try {
      const inflated = zlib.inflateSync(rawStream);
      decoded = inflated.toString('latin1');
    } catch {
      try {
        const inflatedRaw = zlib.inflateRawSync(rawStream);
        decoded = inflatedRaw.toString('latin1');
      } catch {
        decoded = match[1];
      }
    }
    if (decoded.includes('Tj') || decoded.includes('TJ')) {
      extractOperatorsFromStream(decoded);
    }
  }

  const extracted = collectedChunks
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (extracted.length >= 15) {
    return extracted;
  }

  // Fallback: extract printable ASCII sequences for simple PDFs
  const asciiFallback = latin1
    .replace(/[^\x20-\x7E\n]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return asciiFallback.slice(0, 12000);
}

function unescapePdfString(str: string): string {
  return str
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, ' ')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}
