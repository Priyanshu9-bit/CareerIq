import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import type {
  AppView,
  CareerRecommendation,
  JobRole,
  RoadmapStep,
  StudentProfile,
} from '../types';
import { api } from '../services/api';

interface CareerComparisonPageProps {
  profile: StudentProfile;
  roles: JobRole[];
  onSelectRole: (roleId: string, view: AppView) => void;
}

interface ComparedEntry {
  role: JobRole;
  recommendation: CareerRecommendation;
  learningDifficulty: string;
  estimatedRoadmapWeeks: number;
  roadmapPreview: RoadmapStep[];
}

export function CareerComparisonPage({
  profile,
  roles,
  onSelectRole,
}: CareerComparisonPageProps) {
  const [roleA, setRoleA] = useState('ROLE-007'); // Data Scientist
  const [roleB, setRoleB] = useState('ROLE-009'); // AI Engineer
  const [roleC, setRoleC] = useState('ROLE-006'); // Data Analyst
  const [includeThird, setIncludeThird] = useState(false);
  const [compared, setCompared] = useState<ComparedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const ids = includeThird ? [roleA, roleB, roleC] : [roleA, roleB];
    const uniqueIds = Array.from(new Set(ids));
    let active = true;
    setLoading(true);
    setError('');
    api
      .compareCareers(profile, uniqueIds)
      .then((res) => {
        if (active) setCompared(res.compared);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to compare selected career roles.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile, roleA, roleB, roleC, includeThird]);

  const metricChartData = [
    {
      metric: 'Overall Match',
      ...Object.fromEntries(compared.map((c) => [c.role.jobTitle, c.recommendation.matchPercentage])),
    },
    {
      metric: 'Readiness',
      ...Object.fromEntries(compared.map((c) => [c.role.jobTitle, c.recommendation.readinessScore])),
    },
    {
      metric: 'Required Skills',
      ...Object.fromEntries(
        compared.map((c) => [c.role.jobTitle, c.recommendation.breakdown.requiredSkillScore])
      ),
    },
    {
      metric: 'Preferred Skills',
      ...Object.fromEntries(
        compared.map((c) => [c.role.jobTitle, c.recommendation.breakdown.preferredSkillScore])
      ),
    },
    {
      metric: 'Education Fit',
      ...Object.fromEntries(
        compared.map((c) => [c.role.jobTitle, c.recommendation.breakdown.educationScore])
      ),
    },
  ];

  const barColors = ['#6366F1', '#38BDF8', '#10B981'];

  return (
    <div className="space-y-8">
      {/* Header & Role Pickers */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Side-by-Side Career Comparison
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Compare compatibility, skill overlap, learning difficulty, and roadmap duration across career options.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={roleA}
            onChange={(e) => setRoleA(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#0C1220] border border-slate-700 text-xs text-white"
          >
            {roles.map((r) => (
              <option key={r.roleId} value={r.roleId}>
                Role 1: {r.jobTitle}
              </option>
            ))}
          </select>

          <select
            value={roleB}
            onChange={(e) => setRoleB(e.target.value)}
            className="px-3 py-2 rounded-lg bg-[#0C1220] border border-slate-700 text-xs text-white"
          >
            {roles.map((r) => (
              <option key={r.roleId} value={r.roleId}>
                Role 2: {r.jobTitle}
              </option>
            ))}
          </select>

          {includeThird ? (
            <>
              <select
                value={roleC}
                onChange={(e) => setRoleC(e.target.value)}
                className="px-3 py-2 rounded-lg bg-[#0C1220] border border-slate-700 text-xs text-white"
              >
                {roles.map((r) => (
                  <option key={r.roleId} value={r.roleId}>
                    Role 3: {r.jobTitle}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setIncludeThird(false)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Remove 3rd
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setIncludeThird(true)}
              className="px-3 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-xs text-slate-200 whitespace-nowrap"
            >
              + Add 3rd Career
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      {/* Grouped Comparison Bar Chart */}
      <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
        <h3 className="font-display text-base font-semibold text-white mb-4">
          Multi-Factor Comparison Visualization
        </h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metricChartData} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
              <XAxis dataKey="metric" tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A101D',
                  borderColor: '#334155',
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {compared.map((c, idx) => (
                <Bar
                  key={c.role.roleId}
                  dataKey={c.role.jobTitle}
                  fill={barColors[idx % barColors.length]}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={32}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Side-by-Side Structured Columns */}
      {loading ? (
        <div className="text-sm text-slate-400">Comparing career requirements...</div>
      ) : (
        <div
          className={`grid grid-cols-1 gap-6 ${
            compared.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
          }`}
        >
          {compared.map((entry) => (
            <div
              key={entry.role.roleId}
              className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] flex flex-col justify-between space-y-6"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <div className="text-xs text-slate-400">{entry.role.experienceLevel}</div>
                    <h3 className="font-display text-xl font-bold text-white mt-0.5">
                      {entry.role.jobTitle}
                    </h3>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-2xl font-bold text-indigo-300">
                      {entry.recommendation.matchPercentage}%
                    </div>
                    <div className="text-xs text-slate-500">
                      Readiness {entry.recommendation.readinessScore}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800/80">
                    <div className="text-slate-400">Transition Effort</div>
                    <div className="text-white font-semibold mt-1">{entry.learningDifficulty}</div>
                  </div>
                  <div className="p-3 rounded-lg bg-[#070B14] border border-slate-800/80">
                    <div className="text-slate-400">Est. Roadmap</div>
                    <div className="text-white font-mono tabular-nums font-semibold mt-1">
                      {entry.estimatedRoadmapWeeks} weeks
                    </div>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div>
                    <div className="text-xs font-semibold text-emerald-400 mb-1">
                      Your Matched Required Skills
                    </div>
                    <p className="text-slate-200">
                      {entry.recommendation.requiredSkillsMatched.join(' · ') || 'None verified yet'}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-sky-400 mb-1">
                      Insufficient Profile Info (Required)
                    </div>
                    <p className="text-slate-300">
                      {entry.recommendation.requiredSkillsUnverified.join(' · ') || 'All core skills verified'}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-1">
                      Preferred Skills
                    </div>
                    <p className="text-xs text-slate-400">
                      {entry.role.preferredSkills.join(' · ')}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-400 mb-1.5">
                      Recommended First Phases
                    </div>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {entry.roadmapPreview.map((step) => (
                        <li key={step.resourceId}>
                          <span className="font-mono text-indigo-400">{step.weekRange}</span> ·{' '}
                          {step.skill} ({step.estimatedDuration})
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-800/80 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectRole(entry.role.roleId, 'roadmap')}
                  className="flex-1 py-2 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                >
                  Open Roadmap
                </button>
                <button
                  type="button"
                  onClick={() => onSelectRole(entry.role.roleId, 'simulator')}
                  className="flex-1 py-2 px-3 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium transition-colors"
                >
                  Simulate Fit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
