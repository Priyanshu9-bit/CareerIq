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
import { Plus, Trash2, RotateCcw, Info, ArrowUpRight } from 'lucide-react';
import type {
  JobRole,
  ProficiencyLevel,
  ScoringWeights,
  SimulationResult,
  StudentProfile,
} from '../types';
import { api } from '../services/api';

interface SimulatorPageProps {
  profile: StudentProfile;
  roles: JobRole[];
  weights: ScoringWeights;
  selectedRoleId: string;
  onSelectRoleId: (roleId: string) => void;
}

export function SimulatorPage({
  profile,
  roles,
  weights,
  selectedRoleId,
  onSelectRoleId,
}: SimulatorPageProps) {
  const [taxonomy, setTaxonomy] = useState<Array<{ canonical: string; category: string }>>([]);
  const [addedSkills, setAddedSkills] = useState<
    Array<{ skill: string; proficiency: ProficiencyLevel }>
  >([]);
  const [pickSkill, setPickSkill] = useState('Machine Learning');
  const [pickProf, setPickProf] = useState<ProficiencyLevel>('Intermediate');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const targetRole = roles.find((r) => r.roleId === selectedRoleId) || roles[0];

  useEffect(() => {
    api
      .getTaxonomy()
      .then((res) => setTaxonomy(res.skills))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedRoleId) return;
    let active = true;
    setLoading(true);
    setError('');
    api
      .simulateCareer({
        profile,
        targetRoleId: selectedRoleId,
        addedSkills,
        weights,
      })
      .then((res) => {
        if (active) setResult(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to run career simulation.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile, selectedRoleId, addedSkills, weights]);

  const studentSkillSet = new Set(profile.skills.map((s) => s.canonical.toLowerCase()));
  const suggestedRoleSkills = targetRole
    ? [...targetRole.requiredSkills, ...targetRole.preferredSkills].filter(
        (sk) =>
          !studentSkillSet.has(sk.toLowerCase()) &&
          !addedSkills.some((a) => a.skill.toLowerCase() === sk.toLowerCase())
      )
    : [];

  const addSimulatedSkill = (skill: string, proficiency: ProficiencyLevel = 'Intermediate') => {
    setAddedSkills((prev) => {
      const filtered = prev.filter((s) => s.skill.toLowerCase() !== skill.toLowerCase());
      return [...filtered, { skill, proficiency }];
    });
  };

  const removeSimulatedSkill = (skill: string) => {
    setAddedSkills((prev) => prev.filter((s) => s.skill !== skill));
  };

  return (
    <div className="space-y-8">
      {/* Header & Target Role */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            What-If Career Simulator
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Simulate learning new skills and watch your career compatibility recalculate in real time.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedRoleId}
            onChange={(e) => {
              onSelectRoleId(e.target.value);
              setAddedSkills([]);
            }}
            className="px-3.5 py-2 rounded-lg bg-[#0C1220] border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            {roles.map((r) => (
              <option key={r.roleId} value={r.roleId}>
                Simulate for: {r.jobTitle}
              </option>
            ))}
          </select>
          {addedSkills.length > 0 && (
            <button
              type="button"
              onClick={() => setAddedSkills([])}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Explicit Hypothetical Disclaimer */}
      <div className="p-4 rounded-xl border border-indigo-500/30 bg-indigo-500/8 flex items-start gap-3 text-xs text-indigo-200 leading-relaxed">
        <Info className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
        <span>
          {result?.disclaimer ||
            'Hypothetical Simulation Notice: Projected compatibility scores recalculate CareerIQ’s weighted skill-alignment model assuming you acquire the selected skills. This is an educational planning estimate, not a guaranteed employment outcome.'}
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Control Column */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-4">
            <h3 className="font-display text-base font-semibold text-white">
              Quick-Add High-Impact Skills for {targetRole?.jobTitle}
            </h3>
            <p className="text-xs text-slate-400">
              Click any unverified requirement below to simulate acquiring it at Intermediate proficiency:
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedRoleSkills.slice(0, 10).map((sk) => (
                <button
                  key={sk}
                  type="button"
                  onClick={() => addSimulatedSkill(sk, 'Intermediate')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 hover:border-indigo-500 bg-[#070B14] text-xs font-medium text-slate-200 hover:text-white transition-colors"
                >
                  <Plus className="w-3 h-3 text-indigo-400" />
                  <span>{sk}</span>
                </button>
              ))}
              {suggestedRoleSkills.length === 0 && (
                <p className="text-xs text-emerald-400">
                  All listed requirements for this role are already covered in your current or simulated set.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800/80 space-y-2.5">
              <div className="text-xs font-medium text-slate-300">Or simulate any skill from taxonomy:</div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={pickSkill}
                  onChange={(e) => setPickSkill(e.target.value)}
                  className="flex-1 min-w-[150px] px-3 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
                >
                  {taxonomy.map((t) => (
                    <option key={t.canonical} value={t.canonical}>
                      {t.canonical}
                    </option>
                  ))}
                </select>
                <select
                  value={pickProf}
                  onChange={(e) => setPickProf(e.target.value as ProficiencyLevel)}
                  className="px-2.5 py-2 rounded-lg bg-[#070B14] border border-slate-800 text-xs text-white"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
                <button
                  type="button"
                  onClick={() => addSimulatedSkill(pickSkill, pickProf)}
                  className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
                >
                  Simulate
                </button>
              </div>
            </div>
          </div>

          {/* Active Simulated Skills List */}
          <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">
              Hypothetical Skills Added ({addedSkills.length})
            </h3>
            {addedSkills.length > 0 ? (
              <div className="divide-y divide-slate-800/70">
                {addedSkills.map((item) => (
                  <div key={item.skill} className="py-2.5 flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-indigo-200">{item.skill}</span>
                    <div className="flex items-center gap-2">
                      <select
                        value={item.proficiency}
                        onChange={(e) =>
                          addSimulatedSkill(item.skill, e.target.value as ProficiencyLevel)
                        }
                        className="px-2 py-1 rounded bg-[#070B14] border border-slate-700 text-xs text-slate-200"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeSimulatedSkill(item.skill)}
                        aria-label={`Remove simulated ${item.skill}`}
                        className="p-1 text-slate-500 hover:text-red-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Select one or more skills above to preview hypothetical score gains.
              </p>
            )}
          </div>
        </div>

        {/* Right Results Column */}
        <div className="lg:col-span-7 space-y-6">
          {result && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
                  <div className="text-xs text-slate-400">Original Compatibility</div>
                  <div className="font-mono tabular-nums text-3xl font-bold text-slate-300 mt-2">
                    {result.originalCompatibility}%
                  </div>
                </div>
                <div className="p-5 rounded-xl border border-indigo-500/40 bg-[#0D1528]">
                  <div className="text-xs text-indigo-300">Simulated Compatibility</div>
                  <div className="font-mono tabular-nums text-3xl font-bold text-white mt-2">
                    {loading ? '...' : `${result.simulatedCompatibility}%`}
                  </div>
                </div>
                <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
                  <div className="text-xs text-slate-400">Projected Impact</div>
                  <div
                    className={`font-mono tabular-nums text-3xl font-bold mt-2 flex items-center gap-1 ${
                      result.scoreDelta > 0 ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  >
                    <span>
                      {result.scoreDelta > 0 ? `+${result.scoreDelta}%` : `${result.scoreDelta}%`}
                    </span>
                    {result.scoreDelta > 0 && <ArrowUpRight className="w-5 h-5" />}
                  </div>
                </div>
              </div>

              {/* Impact Across Top 6 Careers Chart */}
              <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220]">
                <h3 className="font-display text-base font-semibold text-white mb-1">
                  Cross-Career Spillover Effect
                </h3>
                <p className="text-xs text-slate-400 mb-5">
                  See how acquiring these skills simultaneously impacts your top 6 career pathways.
                </p>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={result.allRolesComparison.map((r) => ({
                        name: r.jobTitle.replace(' Developer', ' Dev').replace(' Engineer', ' Eng'),
                        Original: r.originalScore,
                        Simulated: r.simulatedScore,
                      }))}
                      margin={{ top: 8, right: 12, left: -14, bottom: 8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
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
                      <Bar dataKey="Original" fill="#334155" radius={[4, 4, 0, 0]} maxBarSize={26} />
                      <Bar dataKey="Simulated" fill="#6366F1" radius={[4, 4, 0, 0]} maxBarSize={26} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Newly Matched & Remaining */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
                  <div className="text-xs font-semibold text-emerald-400 mb-2">
                    Newly Matched Skills ({result.newlyMatchedSkills.length})
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {result.newlyMatchedSkills.join(' · ') || 'Select skills on the left to test new matches.'}
                  </p>
                </div>
                <div className="p-5 rounded-xl border border-slate-800/80 bg-[#0C1220]">
                  <div className="text-xs font-semibold text-sky-400 mb-2">
                    Remaining Unverified / Improvable ({result.remainingGaps.length})
                  </div>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {result.remainingGaps
                      .slice(0, 6)
                      .map((g) => g.skill)
                      .join(' · ') || 'All role skills covered!'}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
