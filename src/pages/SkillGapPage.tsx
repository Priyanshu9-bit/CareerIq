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
import { CheckCircle2, AlertTriangle, HelpCircle, Plus } from 'lucide-react';
import type { JobRole, SkillGapItem, StudentProfile } from '../types';
import { api } from '../services/api';

interface SkillGapPageProps {
  profile: StudentProfile;
  roles: JobRole[];
  selectedRoleId: string;
  onSelectRoleId: (roleId: string) => void;
  onConfirmSkill: (skillName: string) => Promise<void>;
  onOpenRoadmap: (roleId: string) => void;
}

const PROF_TO_NUM: Record<string, number> = {
  'Not Mentioned': 0,
  Beginner: 35,
  Intermediate: 75,
  Advanced: 100,
};

export function SkillGapPage({
  profile,
  roles,
  selectedRoleId,
  onSelectRoleId,
  onConfirmSkill,
  onOpenRoadmap,
}: SkillGapPageProps) {
  const [data, setData] = useState<{
    role: JobRole;
    skillGaps: SkillGapItem[];
    readinessScore: number;
    demonstratedCount: number;
    improvementCount: number;
    insufficientInfoCount: number;
    epistemicNotice: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [addingSkill, setAddingSkill] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getSkillGap(profile, selectedRoleId)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to compute skill gap analysis.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile, selectedRoleId, retryCount]);

  const handleConfirmUnverified = async (skill: string) => {
    setAddingSkill(skill);
    setError('');
    try {
      await onConfirmSkill(skill);
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to add ${skill} to your profile.`);
    } finally {
      setAddingSkill(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 rounded-xl border border-slate-800 bg-[#0C1220] text-sm text-slate-400">
        Computing 3-state skill gap profile...
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="p-6 rounded-xl border border-red-500/30 bg-red-500/10 flex flex-wrap items-center justify-between gap-4 text-sm text-red-200">
        <span>{error}</span>
        <button
          type="button"
          onClick={() => setRetryCount((c) => c + 1)}
          className="px-3.5 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-medium text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const demonstrated = data.skillGaps.filter((g) => g.status === 'demonstrated');
  const improvement = data.skillGaps.filter((g) => g.status === 'requires_improvement');
  const insufficient = data.skillGaps.filter((g) => g.status === 'insufficient_information');

  const chartData = data.skillGaps.slice(0, 10).map((g) => ({
    skill: g.skill,
    Current: PROF_TO_NUM[g.currentProficiency] ?? 0,
    Target: PROF_TO_NUM[g.targetProficiency] ?? 75,
  }));

  return (
    <div className="space-y-8">
      {/* Controls & Career Readiness */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Intelligent Skill Gap Analysis
          </h2>
          <p className="text-sm text-slate-400 mt-1">{data.epistemicNotice}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedRoleId}
            onChange={(e) => onSelectRoleId(e.target.value)}
            className="px-3.5 py-2 rounded-lg bg-[#0C1220] border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            {roles.map((r) => (
              <option key={r.roleId} value={r.roleId}>
                {r.jobTitle}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onOpenRoadmap(selectedRoleId)}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium whitespace-nowrap"
          >
            View Learning Roadmap
          </button>
        </div>
      </div>

      {/* Readiness KPI + 3-State Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="text-xs text-slate-400">Career Readiness Score</div>
          <div className="font-mono tabular-nums text-3xl font-bold text-indigo-300 mt-2">
            {data.readinessScore}%
          </div>
          <div className="text-xs text-slate-500 mt-1">{data.role.jobTitle}</div>
        </div>
        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="flex items-center gap-1.5 text-xs text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Demonstrated Skills</span>
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">
            {data.demonstratedCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Meets or exceeds target</div>
        </div>
        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="flex items-center gap-1.5 text-xs text-amber-400">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Requiring Improvement</span>
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">
            {data.improvementCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Beginner level · Upgradeable</div>
        </div>
        <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
          <div className="flex items-center gap-1.5 text-xs text-sky-400">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Insufficient Information</span>
          </div>
          <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">
            {data.insufficientInfoCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Unmentioned · Not assumed absent</div>
        </div>
      </div>

      {/* Comparison Chart */}
      <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
        <h3 className="font-display text-base font-semibold text-white mb-1">
          Proficiency Comparison: Current Profile vs. {data.role.jobTitle} Target
        </h3>
        <p className="text-xs text-slate-400 mb-5">
          Zero values indicate insufficient profile information rather than verified lack of ability.
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
              <XAxis
                dataKey="skill"
                tick={{ fill: '#94A3B8', fontSize: 11 }}
                interval={0}
                angle={-20}
                textAnchor="end"
              />
              <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0A101D',
                  borderColor: '#334155',
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Current" fill="#6366F1" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="Target" fill="#334155" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Three Classified Groups */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 1. Demonstrated */}
        <div className="rounded-xl border border-slate-800/80 bg-[#0C1220] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-display text-sm font-semibold text-emerald-400">
              1. Demonstrated Skills
            </h3>
            <span className="font-mono tabular-nums text-xs text-slate-400">
              {demonstrated.length}
            </span>
          </div>
          <div className="space-y-4">
            {demonstrated.map((item) => (
              <div key={item.skill} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-white">{item.skill}</span>
                  <span className="text-xs text-emerald-400 font-mono">
                    {item.currentProficiency}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {item.requirementType} · Target {item.targetProficiency}
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{ width: `${PROF_TO_NUM[item.currentProficiency]}%` }}
                  />
                </div>
              </div>
            ))}
            {demonstrated.length === 0 && (
              <p className="text-xs text-slate-500">
                No role skills demonstrated at target proficiency yet.
              </p>
            )}
          </div>
        </div>

        {/* 2. Requires Improvement */}
        <div className="rounded-xl border border-slate-800/80 bg-[#0C1220] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-display text-sm font-semibold text-amber-400">
              2. Requiring Improvement
            </h3>
            <span className="font-mono tabular-nums text-xs text-slate-400">
              {improvement.length}
            </span>
          </div>
          <div className="space-y-4">
            {improvement.map((item) => (
              <div key={item.skill} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-white">{item.skill}</span>
                  <span className="text-xs text-amber-400 font-mono">
                    {item.currentProficiency} → {item.targetProficiency}
                  </span>
                </div>
                <div className="text-xs text-slate-500">
                  {item.requirementType} · {item.priority} priority
                </div>
                <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full bg-amber-500 rounded-full w-2/5" />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{item.note}</p>
              </div>
            ))}
            {improvement.length === 0 && (
              <p className="text-xs text-slate-500">
                All documented role skills already meet target proficiency.
              </p>
            )}
          </div>
        </div>

        {/* 3. Insufficient Information */}
        <div className="rounded-xl border border-slate-800/80 bg-[#0C1220] p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="font-display text-sm font-semibold text-sky-400">
              3. Insufficient Information
            </h3>
            <span className="font-mono tabular-nums text-xs text-slate-400">
              {insufficient.length}
            </span>
          </div>
          <div className="space-y-4">
            {insufficient.map((item) => (
              <div key={item.skill} className="space-y-1.5 pb-3 border-b border-slate-800/60 last:border-b-0">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-white">{item.skill}</span>
                  <span className="text-xs text-sky-400">{item.priority} priority</span>
                </div>
                <div className="text-xs text-slate-500">
                  {item.requirementType} · Not yet mentioned on profile
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    disabled={addingSkill === item.skill}
                    onClick={() => handleConfirmUnverified(item.skill)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300 disabled:opacity-50"
                  >
                    <Plus className="w-3 h-3" />
                    <span>
                      {addingSkill === item.skill
                        ? 'Adding...'
                        : 'I already know this — add to profile'}
                    </span>
                  </button>
                </div>
              </div>
            ))}
            {insufficient.length === 0 && (
              <p className="text-xs text-slate-500">
                Every required and preferred skill for this role is already documented on your profile.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
