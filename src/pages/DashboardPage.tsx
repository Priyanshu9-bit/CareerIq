import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from 'recharts';
import { ArrowRight, Sparkles, RefreshCw } from 'lucide-react';
import type {
  ActivityItem,
  AppView,
  CareerRecommendation,
  StudentProfile,
} from '../types';
import { api } from '../services/api';

interface DashboardPageProps {
  profile: StudentProfile;
  completion: number;
  recommendations: CareerRecommendation[];
  activities: ActivityItem[];
  onNavigate: (view: AppView) => void;
  onSelectRole: (roleId: string, targetView: AppView) => void;
  onProfileReloaded: (profile: StudentProfile, completion: number) => Promise<void>;
}

const CHART_COLORS = ['#6366F1', '#38BDF8', '#10B981', '#F59E0B', '#A855F7', '#64748B'];

export function DashboardPage({
  profile,
  completion,
  recommendations,
  activities,
  onNavigate,
  onSelectRole,
  onProfileReloaded,
}: DashboardPageProps) {
  const [samples, setSamples] = useState<
    Array<{ id: string; name: string; education: string; skillCount: number; topSkills: string[] }>
  >([]);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);
  const [sampleError, setSampleError] = useState('');

  useEffect(() => {
    api
      .getSamples()
      .then((res) => setSamples(res.samples))
      .catch(() => {});
  }, []);

  const topFive = recommendations.slice(0, 5);
  const topMatch = topFive[0];

  const handleLoadSample = async (sampleId: string) => {
    setLoadingSample(sampleId);
    setSampleError('');
    try {
      const res = await api.loadSampleProfile(sampleId);
      await onProfileReloaded(res.profile, res.completion);
    } catch (err) {
      setSampleError(err instanceof Error ? err.message : 'Unable to load sample profile.');
    } finally {
      setLoadingSample(null);
    }
  };

  // Skill distribution by category
  const categoryMap = new Map<string, number>();
  let technicalCount = 0;
  let softCount = 0;
  for (const sk of profile.skills) {
    const cat = sk.category || 'Technical';
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    if (cat === 'Soft Skill') softCount++;
    else technicalCount++;
  }
  for (const soft of profile.softSkills || []) {
    if (!profile.skills.some((s) => s.canonical.toLowerCase() === soft.toLowerCase())) {
      softCount++;
      categoryMap.set('Soft Skill', (categoryMap.get('Soft Skill') || 0) + 1);
    }
  }

  const categoryData = Array.from(categoryMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  const barData = topFive.map((rec) => ({
    name: rec.jobTitle.replace(' Developer', ' Dev').replace(' Engineer', ' Eng'),
    fullTitle: rec.jobTitle,
    match: rec.matchPercentage,
    readiness: rec.readinessScore,
  }));

  const demonstratedCount =
    topMatch?.skillGaps.filter((g) => g.status === 'demonstrated').length ?? 0;
  const improveCount =
    topMatch?.skillGaps.filter((g) => g.status === 'requires_improvement').length ?? 0;
  const unverifiedCount =
    topMatch?.skillGaps.filter((g) => g.status === 'insufficient_information').length ?? 0;

  return (
    <div className="space-y-8">
      {/* Welcome & One-Click Sample Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            Welcome back, {profile.name || 'Student'}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            {profile.education || 'Education not specified'} · {profile.college || 'University profile'} · Class of{' '}
            <span className="font-mono tabular-nums">{profile.graduationYear || 2026}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="sample-select" className="text-xs text-slate-400 mr-1">
            Quick Demo Persona:
          </label>
          <select
            id="sample-select"
            disabled={Boolean(loadingSample)}
            onChange={(e) => {
              if (e.target.value) handleLoadSample(e.target.value);
            }}
            defaultValue=""
            className="px-3 py-2 rounded-lg bg-[#0C1220] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="" disabled>
              Load prebuilt student profile...
            </option>
            {samples.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.education} · {s.skillCount} skills)
              </option>
            ))}
          </select>
          {loadingSample && <RefreshCw className="w-4 h-4 text-indigo-400 animate-spin" />}
        </div>
      </div>

      {sampleError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300"
        >
          {sampleError}
        </div>
      )}

      {/* Primary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="text-xs text-slate-400">Profile Completion</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">
            {completion}%
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 mt-3 overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all"
              style={{ width: `${completion}%` }}
            />
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="text-xs text-slate-400">Career Readiness (Top Match)</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-emerald-400 mt-2">
            {topMatch ? `${topMatch.readinessScore}%` : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-2 truncate">
            {topMatch ? topMatch.jobTitle : 'Add skills to analyze'}
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="text-xs text-slate-400">Highest Compatibility</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-indigo-300 mt-2">
            {topMatch ? `${topMatch.matchPercentage}%` : '—'}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            TF-IDF Cosine: <span className="font-mono tabular-nums">{topMatch?.breakdown.tfidfCosineScore ?? 0}%</span>
          </div>
        </div>

        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="text-xs text-slate-400">Verified Skills Inventory</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">
            {technicalCount + softCount}
          </div>
          <div className="text-xs text-slate-400 mt-2">
            <span className="font-mono tabular-nums">{technicalCount}</span> Technical ·{' '}
            <span className="font-mono tabular-nums">{softCount}</span> Soft
          </div>
        </div>
      </div>

      {/* Charts Row: Top 5 Career Compatibility + Skill Category Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Top 5 Career Compatibility
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Calculated live from required, preferred, education, and project signals
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 whitespace-nowrap"
            >
              Full Breakdown →
            </button>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={{ stroke: '#1E293B' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="%"
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A101D',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value: unknown) => [`${value}%`, 'Compatibility']}
                />
                <Bar dataKey="match" fill="#6366F1" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] flex flex-col">
          <div className="mb-4">
            <h3 className="font-display text-base font-semibold text-white">
              Skill Distribution
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Technical vs. Soft Skills across taxonomy domains
            </p>
          </div>

          {categoryData.length > 0 ? (
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {categoryData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0A101D',
                        borderColor: '#334155',
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2">
                {categoryData.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="text-slate-300 truncate">{item.name}</span>
                    </div>
                    <span className="font-mono tabular-nums text-slate-400">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
              <p className="text-sm text-slate-400 mb-3">
                No skills documented on your profile yet.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('profile')}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium"
              >
                Add Skills or Extract from Resume
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Top 5 Recommendations Table + Skill Gap Summary & Next Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-800/80 bg-[#0C1220] overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800/80 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-white">
              Top 5 Recommended Careers
            </h3>
            <span className="text-xs text-slate-500">Click any role for gap &amp; roadmap</span>
          </div>
          <div className="divide-y divide-slate-800/70">
            {topFive.map((rec, idx) => (
              <div
                key={rec.roleId}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-800/30 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono tabular-nums text-xs text-slate-500">
                      0{idx + 1}
                    </span>
                    <span className="font-semibold text-sm text-white truncate">
                      {rec.jobTitle}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mt-1 truncate">
                    Matched: {rec.requiredSkillsMatched.join(', ') || 'Baseline education fit'}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <div className="font-mono tabular-nums text-sm font-bold text-indigo-300">
                      {rec.matchPercentage}%
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Readiness {rec.readinessScore}%
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectRole(rec.roleId, 'skill-gap')}
                      className="px-2.5 py-1.5 rounded-md border border-slate-700 hover:border-slate-500 text-xs text-slate-200 transition-colors whitespace-nowrap"
                    >
                      Skill Gap
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRole(rec.roleId, 'roadmap')}
                      className="px-2.5 py-1.5 rounded-md bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-200 text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      Roadmap
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Skill Gap Snapshot */}
          <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-base font-semibold text-white">
                Skill Gap Snapshot ({topMatch?.jobTitle || 'Target Role'})
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('skill-gap')}
                className="text-xs text-indigo-400 hover:text-indigo-300"
              >
                Inspect →
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800/80">
                <div className="font-mono tabular-nums text-xl font-bold text-emerald-400">
                  {demonstratedCount}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Demonstrated</div>
              </div>
              <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800/80">
                <div className="font-mono tabular-nums text-xl font-bold text-amber-400">
                  {improveCount}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Need Growth</div>
              </div>
              <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800/80">
                <div className="font-mono tabular-nums text-xl font-bold text-sky-400">
                  {unverifiedCount}
                </div>
                <div className="text-[11px] text-slate-400 mt-1">Insufficient Info</div>
              </div>
            </div>
            <p className="text-xs text-slate-400 mt-4 leading-relaxed">
              Unmentioned skills are treated as insufficient information—never assumed missing.
            </p>
          </div>

          {/* Recommended Next Actions */}
          <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
            <h3 className="font-display text-base font-semibold text-white mb-4">
              Recommended Next Actions
            </h3>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigate('simulator')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-slate-800 hover:border-indigo-500/50 bg-[#070B14] text-left transition-colors"
              >
                <div>
                  <div className="text-sm font-medium text-white">Run What-If Simulator</div>
                  <div className="text-xs text-slate-400">
                    Test adding {topMatch?.requiredSkillsUnverified[0] || 'Machine Learning'} to your profile
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-400 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="w-full flex items-center justify-between px-4 py-3 rounded-lg border border-slate-800 hover:border-indigo-500/50 bg-[#070B14] text-left transition-colors"
              >
                <div>
                  <div className="text-sm font-medium text-white flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Ask AI Career Assistant</span>
                  </div>
                  <div className="text-xs text-slate-400">
                    Get tailored project ideas and role comparisons
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-400 shrink-0" />
              </button>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
            <h3 className="font-display text-base font-semibold text-white mb-3">
              Recent Activity
            </h3>
            {activities.length > 0 ? (
              <div className="space-y-3">
                {activities.slice(0, 4).map((act) => (
                  <div key={act.id} className="text-xs flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium text-slate-200">{act.action}</div>
                      <div className="text-slate-400 truncate">{act.details}</div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-500 shrink-0">
                      {act.createdAt.slice(0, 10)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Profile updates and roadmap milestones will appear here.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
