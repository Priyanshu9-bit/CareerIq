import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ChevronRight,
  Compass,
  Layers,
  Sliders,
  Target,
  BookOpen,
  MessageSquare,
  Check,
  Search,
} from 'lucide-react';
import type { AppView, JobRole } from '../types';
import { api } from '../services/api';
import { SafeImage } from '../components/SafeImage';

interface LandingPageProps {
  onNavigate: (view: AppView) => void;
  onQuickDemoLogin: () => Promise<void>;
  demoLoading: boolean;
  isSignedIn?: boolean;
}

export function LandingPage({
  onNavigate,
  onQuickDemoLogin,
  demoLoading,
  isSignedIn = false,
}: LandingPageProps) {
  const [roles, setRoles] = useState<JobRole[]>([]);
  const [roleSearch, setRoleSearch] = useState('');
  const [selectedRole, setSelectedRole] = useState<JobRole | null>(null);

  useEffect(() => {
    api
      .getCareers()
      .then((res) => {
        setRoles(res.roles);
        if (res.roles.length > 0) setSelectedRole(res.roles[0]);
      })
      .catch(() => {});
  }, []);

  const filteredRoles = roles.filter(
    (r) =>
      r.jobTitle.toLowerCase().includes(roleSearch.toLowerCase()) ||
      r.requiredSkills.some((s) => s.toLowerCase().includes(roleSearch.toLowerCase()))
  );

  const handlePrimaryStart = () => {
    if (isSignedIn) {
      onNavigate('dashboard');
    } else {
      onNavigate('login');
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100">
      {/* Top Bar Contract: strictly 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#070B14]/90 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto h-16 px-6 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            CareerIQ
          </a>

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
            aria-label="Primary navigation"
          >
            <a
              href="#how-it-works"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#features"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              AI Features
            </a>
            <a
              href="#explore-careers"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Explore Careers
            </a>
            <a
              href="#why-careeriq"
              className="hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Why CareerIQ
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'Open Workspace' : 'Analyze My Profile'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden border-b border-slate-800/80">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.14),transparent_55%)]"
          aria-hidden="true"
        />
        <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-sm font-medium text-indigo-400 mb-4">
                AI Student Skill &amp; Career Intelligence
              </p>
              <h1 className="font-display text-[clamp(2.25rem,4vw,3.5rem)] font-bold tracking-tight text-white leading-[1.08] mb-5">
                Your Skills. Your Future. Powered by AI.
              </h1>
              <p className="text-base lg:text-lg text-slate-400 leading-relaxed max-w-xl mb-8">
                Discover the career paths that match your potential and build a personalized roadmap
                to achieve your dream job. Explainable scoring, evidence-grounded skill extraction,
                and real what-if career simulation.
              </p>

              <div className="flex flex-wrap items-center gap-4 mb-6">
                <button
                  type="button"
                  onClick={handlePrimaryStart}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  <span>{isSignedIn ? 'Open Workspace' : 'Analyze My Profile'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#explore-careers"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-slate-700 hover:border-slate-500 bg-slate-900/60 text-slate-200 hover:text-white text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <span>Explore Careers</span>
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={onQuickDemoLogin}
                  disabled={demoLoading}
                  className="text-indigo-400 hover:text-indigo-300 font-medium underline underline-offset-4 transition-colors disabled:opacity-60"
                >
                  {demoLoading
                    ? 'Signing in...'
                    : isSignedIn
                    ? 'Go to Student Dashboard'
                    : 'Sign in with Google for Instant Workspace'}
                </button>
                <span aria-hidden="true">·</span>
                <a
                  href="/api/docs"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-slate-200 transition-colors"
                >
                  Inspect OpenAPI Docs
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative h-full min-h-[300px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-800 bg-[#0D1322]">
                <SafeImage
                  src="/src/assets/images/hero_career_intelligence_1797243009764.jpg"
                  alt="CareerIQ spatial skill trajectory model"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/90 via-[#070B14]/25 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4">
                  <div>
                    <div className="text-xs text-slate-300 mb-1">
                      Discover Your Potential · Bridge Your Skill Gaps
                    </div>
                    <div className="font-display text-sm font-semibold text-white">
                      Weighted Multi-Factor Engine · TF-IDF Cosine Similarity
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-lg font-bold text-indigo-300">60 / 20 / 10 / 10</div>
                    <div className="text-[11px] text-slate-400">Configurable Weights</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-column quantitative proof strip below hero split */}
          <div className="mt-14 pt-8 border-t border-slate-800/80 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white">105</div>
              <div className="text-sm text-slate-400 mt-1">Diverse Student Profiles Validated</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white">20</div>
              <div className="text-sm text-slate-400 mt-1">Structured Technical Career Roles</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white">115+</div>
              <div className="text-sm text-slate-400 mt-1">Curated Real Learning Resources</div>
            </div>
            <div>
              <div className="font-mono tabular-nums text-2xl font-bold text-white">3-State</div>
              <div className="text-sm text-slate-400 mt-1">Epistemic Skill Gap Classification</div>
            </div>
          </div>
        </div>
      </section>

      {/* How CareerIQ Works */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-6 py-20 border-b border-slate-800/80">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight mb-3">
            How CareerIQ Works
          </h2>
          <p className="text-slate-400 leading-relaxed">
            Every recommendation traces back to concrete evidence in your academic background,
            projects, and demonstrated competencies—never opaque scores or guessed skills.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              num: '01.',
              title: 'Capture Your Profile',
              body: 'Enter structured forms, describe your background in plain English, or upload a PDF resume. Review and confirm every extracted skill before saving.',
            },
            {
              num: '02.',
              title: 'Extract Verified Skills',
              body: 'Our taxonomy normalizer maps synonyms, respects negations, and records proficiency only when backed by explicit textual evidence.',
            },
            {
              num: '03.',
              title: 'Score & Explain Matches',
              body: 'Compare your profile against 20 job roles using required skills (60%), preferred skills (20%), education (10%), and project relevance + TF-IDF (10%).',
            },
            {
              num: '04.',
              title: 'Simulate & Learn',
              body: 'Test hypothetical skills in the What-If Simulator and follow a week-by-week learning roadmap built from verified educational courses.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] flex flex-col"
            >
              <div className="font-mono tabular-nums text-sm font-semibold text-indigo-400 mb-3">
                {step.num}
              </div>
              <h3 className="font-display text-base font-semibold text-white mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Asymmetric Bento: AI-Powered Features + Skill Gap Intelligence + Personalized Learning */}
      <section id="features" className="max-w-[1200px] mx-auto px-6 py-20 border-b border-slate-800/80">
        <div className="max-w-2xl mb-12">
          <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight mb-3">
            AI-Powered Career &amp; Skill Intelligence
          </h2>
          <p className="text-slate-400 leading-relaxed">
            Built for transparent academic guidance: understand not just which roles fit today,
            but exactly why—and what single next skill creates the highest career leverage.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Wide Feature 1 */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800/80 bg-[#0C1220] overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-7 p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="text-xs text-indigo-400 font-medium mb-2">
                  Explainable Recommendation Engine
                </div>
                <h3 className="font-display text-xl font-bold text-white mb-3">
                  Transparent Multi-Factor Career Scoring
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-5">
                  Adjust required, preferred, education, and project weights in real time. Inspect
                  matched skills, TF-IDF cosine similarity, relevant projects, and plain-English
                  evidence behind all Top 5 career pathways.
                </p>
              </div>
              <div className="text-xs text-slate-400 font-mono tabular-nums">
                Python Developer · Data Analyst · Backend · Data Scientist · ML Engineer
              </div>
            </div>
            <div className="md:col-span-5 min-h-[220px] border-t md:border-t-0 md:border-l border-slate-800/80">
              <SafeImage
                src="/src/assets/images/feature_skill_graph_1797243009779.jpg"
                alt="Skill graph intelligence architecture"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Narrow Feature 2: 3-State Skill Gap Intelligence */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800/80 bg-[#0C1220] p-6 lg:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs text-sky-400 font-medium mb-2">
                Skill Gap Intelligence
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-3">
                Missing Data Never Means Lacking Ability
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">
                CareerIQ separates verified gaps from unmentioned profile data across three clear
                states so students are never unfairly penalized for incomplete resumes.
              </p>
            </div>
            <div className="space-y-3 border-t border-slate-800/80 pt-5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-emerald-400 font-medium">Demonstrated Skills</span>
                <span className="text-xs text-slate-400">Meets target proficiency</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-amber-400 font-medium">Requires Improvement</span>
                <span className="text-xs text-slate-400">Beginner → Intermediate</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sky-400 font-medium">Insufficient Information</span>
                <span className="text-xs text-slate-400">Unmentioned · Not deficient</span>
              </div>
            </div>
          </div>

          {/* Narrow Feature 3: What-If Simulator + AI Assistant */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800/80 bg-[#0C1220] p-6 lg:p-8 flex flex-col justify-between">
            <div>
              <div className="text-xs text-indigo-400 font-medium mb-2">
                Interactive Planning
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-3">
                What-If Career Simulator &amp; AI Advisor
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed mb-6">
                Simulate acquiring Statistics, Machine Learning, or Docker to see deterministic
                compatibility shifts before investing months in coursework—then ask the contextual
                AI Career Assistant to compare roles or suggest capstone projects.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 border-t border-slate-800/80 pt-5">
              <div>
                <div className="text-xs text-slate-400">Before Simulation</div>
                <div className="font-mono tabular-nums text-xl font-bold text-slate-300 mt-0.5">
                  58.4%
                </div>
              </div>
              <div>
                <div className="text-xs text-indigo-400">Hypothetical +3 Skills</div>
                <div className="font-mono tabular-nums text-xl font-bold text-emerald-400 mt-0.5">
                  84.2%
                </div>
              </div>
            </div>
          </div>

          {/* Wide Feature 4: Personalized Learning */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800/80 bg-[#0C1220] overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-5 min-h-[220px] border-b md:border-b-0 md:border-r border-slate-800/80">
              <SafeImage
                src="/src/assets/images/feature_learning_path_1797243010909.jpg"
                alt="Personalized phased learning architecture"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="md:col-span-7 p-6 lg:p-8 flex flex-col justify-between">
              <div>
                <div className="text-xs text-indigo-400 font-medium mb-2">
                  Personalized Learning Roadmaps
                </div>
                <h3 className="font-display text-xl font-bold text-white mb-3">
                  Prerequisite-Ordered Weekly Study Plans
                </h3>
                <p className="text-sm text-slate-400 leading-relaxed mb-5">
                  Every target role generates a week-by-week sequence mapped directly to curated
                  courses from MIT OCW, CS50, Kaggle, Fast.ai, MDN, and official docs—paired with
                  concrete portfolio projects and saved completion tracking.
                </p>
              </div>
              <div className="text-xs text-slate-400">
                Phase Ordering · Real Course URLs · Practical Capstone Projects
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Explore Careers Interactive Preview */}
      <section id="explore-careers" className="max-w-[1200px] mx-auto px-6 py-20 border-b border-slate-800/80">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight mb-3">
              Explore 20 Career Pathways
            </h2>
            <p className="text-slate-400">
              Inspect live required and preferred skill blueprints straight from CareerIQ’s
              structured career role dataset.
            </p>
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={roleSearch}
              onChange={(e) => setRoleSearch(e.target.value)}
              placeholder="Filter roles or skills..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#0C1220] border border-slate-800 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 border border-slate-800/80 rounded-xl bg-[#0C1220] divide-y divide-slate-800/70 max-h-[440px] overflow-y-auto">
            {filteredRoles.map((role) => {
              const active = selectedRole?.roleId === role.roleId;
              return (
                <button
                  key={role.roleId}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`w-full text-left px-5 py-3.5 flex items-center justify-between gap-4 transition-colors ${
                    active ? 'bg-indigo-500/12 text-white' : 'hover:bg-slate-800/40 text-slate-300'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{role.jobTitle}</div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">
                      {role.experienceLevel} · {role.requiredSkills.length} required skills
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${active ? 'text-indigo-400' : 'text-slate-600'}`}
                  />
                </button>
              );
            })}
            {filteredRoles.length === 0 && (
              <div className="p-6 text-sm text-slate-400 text-center">
                No career roles matched "{roleSearch}".
              </div>
            )}
          </div>

          <div className="lg:col-span-7 border border-slate-800/80 rounded-xl bg-[#0C1220] p-6 lg:p-8 flex flex-col justify-between">
            {selectedRole ? (
              <>
                <div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums mb-2">
                    {selectedRole.roleId} · {selectedRole.experienceLevel}
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white mb-3">
                    {selectedRole.jobTitle}
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed mb-6">
                    {selectedRole.description}
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-5 border-t border-slate-800/80">
                    <div>
                      <div className="text-xs font-semibold text-indigo-400 mb-2.5">
                        Required Core Skills (60% Weight)
                      </div>
                      <ul className="space-y-1.5 text-sm text-slate-200">
                        {selectedRole.requiredSkills.map((sk) => (
                          <li key={sk} className="flex items-center gap-2">
                            <Check className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                            <span>{sk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-400 mb-2.5">
                        Preferred &amp; Differentiating Skills (20% Weight)
                      </div>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {selectedRole.preferredSkills.join(' · ')}
                      </p>

                      <div className="text-xs font-semibold text-slate-400 mt-5 mb-1.5">
                        Education Compatibility
                      </div>
                      <p className="text-sm text-slate-400">
                        {selectedRole.educationRequirements.join(' · ')}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
                  <span className="text-xs text-slate-400">
                    Check your personalized match score and learning roadmap for this role.
                  </span>
                  <button
                    type="button"
                    onClick={onQuickDemoLogin}
                    disabled={demoLoading}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    <span>Test My Fit Now</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-400">Loading career definitions...</div>
            )}
          </div>
        </div>
      </section>

      {/* Why CareerIQ */}
      <section id="why-careeriq" className="max-w-[1200px] mx-auto px-6 py-20 border-b border-slate-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl lg:text-3xl font-bold text-white tracking-tight mb-4">
              Why CareerIQ Stands Apart
            </h2>
            <p className="text-slate-400 leading-relaxed mb-6">
              Traditional career portals match keywords blindly and penalize students for omitted
              details. CareerIQ pairs rigorous NLP extraction with epistemic humility and full
              scoring transparency.
            </p>
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <span>{isSignedIn ? 'Open Workspace' : 'Start Free Analysis'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              {
                icon: Compass,
                title: 'Zero Fabricated Skills',
                desc: 'Skills are extracted strictly from explicit evidence with negation awareness—never hallucinated.',
              },
              {
                icon: Target,
                title: 'Fair Handling of Unknowns',
                desc: 'Unlisted skills are labeled Insufficient Information so incomplete profiles receive honest guidance.',
              },
              {
                icon: Sliders,
                title: 'Deterministic What-If Engine',
                desc: 'Hypothetical simulations execute the exact production scoring formula with transparent deltas.',
              },
              {
                icon: BookOpen,
                title: 'Verified Learning Pathways',
                desc: 'Every gap links directly to curated documentation, university MOOCs, and practical capstone projects.',
              },
              {
                icon: Layers,
                title: 'Cross-Role Comparison',
                desc: 'Compare up to three target careers side-by-side on required overlap, difficulty, and study duration.',
              },
              {
                icon: MessageSquare,
                title: 'Resilient AI Career Advisor',
                desc: 'Combines Gemini server-side reasoning with an always-available local contextual counselor.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]"
                >
                  <Icon className="w-4 h-4 text-indigo-400 mb-3" />
                  <h3 className="font-display text-sm font-semibold text-white mb-1.5">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-3">
          <span className="font-display font-semibold text-slate-300">CareerIQ</span>
          <span aria-hidden="true">·</span>
          <span>Discover Your Potential. Bridge Your Skill Gaps. Build Your Future.</span>
        </div>
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={handlePrimaryStart}
            className="hover:text-slate-200 transition-colors"
          >
            {isSignedIn ? 'Open Workspace' : 'Sign In'}
          </button>
          <a
            href="/api/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-200 transition-colors"
          >
            API Swagger
          </a>
        </div>
      </footer>
    </div>
  );
}
