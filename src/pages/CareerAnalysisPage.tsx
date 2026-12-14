import { useState } from 'react';
import { RotateCcw, Sliders, ChevronDown, ChevronUp } from 'lucide-react';
import type {
  AppView,
  CareerRecommendation,
  ScoringWeights,
  StudentProfile,
} from '../types';
import { api } from '../services/api';

interface CareerAnalysisPageProps {
  profile: StudentProfile;
  recommendations: CareerRecommendation[];
  weights: ScoringWeights;
  onWeightsApplied: (weights: ScoringWeights, recs: CareerRecommendation[]) => void;
  onSelectRole: (roleId: string, targetView: AppView) => void;
}

const DEFAULT_WEIGHTS: ScoringWeights = {
  requiredSkill: 60,
  preferredSkill: 20,
  education: 10,
  projectAndInterest: 10,
};

export function CareerAnalysisPage({
  profile,
  recommendations,
  weights,
  onWeightsApplied,
  onSelectRole,
}: CareerAnalysisPageProps) {
  const [localWeights, setLocalWeights] = useState<ScoringWeights>(weights);
  const [recomputing, setRecomputing] = useState(false);
  const [error, setError] = useState('');
  const [showAll20, setShowAll20] = useState(false);
  const [expandedRoleId, setExpandedRoleId] = useState<string>(
    recommendations[0]?.roleId || ''
  );

  const totalWeight =
    localWeights.requiredSkill +
    localWeights.preferredSkill +
    localWeights.education +
    localWeights.projectAndInterest;

  const applyWeights = async (next: ScoringWeights) => {
    const sum =
      next.requiredSkill + next.preferredSkill + next.education + next.projectAndInterest;
    if (sum <= 0) {
      setError('At least one scoring factor must be greater than 0% before applying weights.');
      return;
    }
    setError('');
    setRecomputing(true);
    try {
      const res = await api.analyzeCareer(profile, next);
      onWeightsApplied(res.weights, res.allRecommendations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to recalculate career scores.');
    } finally {
      setRecomputing(false);
    }
  };

  const handleReset = () => {
    setLocalWeights(DEFAULT_WEIGHTS);
    applyWeights(DEFAULT_WEIGHTS);
  };

  const displayed = showAll20 ? recommendations : recommendations.slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Configurable Scoring Weights Panel */}
      <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-4 h-4 text-indigo-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Explainable Scoring Weights (Normalized Automatically)
              </h2>
              <p className="text-xs text-slate-400">
                Tune how CareerIQ prioritizes required skills, preferred tools, education, and projects.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:text-white"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset (60/20/10/10)</span>
            </button>
            <button
              type="button"
              onClick={() => applyWeights(localWeights)}
              disabled={recomputing}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors disabled:opacity-60"
            >
              {recomputing ? 'Recalculating...' : 'Apply Weights'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { key: 'requiredSkill' as const, label: 'Required Skill Match' },
            { key: 'preferredSkill' as const, label: 'Preferred Skill Match' },
            { key: 'education' as const, label: 'Education Compatibility' },
            { key: 'projectAndInterest' as const, label: 'Project & Interest Fit' },
          ].map((item) => {
            const pct = totalWeight > 0 ? Math.round((localWeights[item.key] / totalWeight) * 100) : 0;
            return (
              <div key={item.key} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300">{item.label}</span>
                  <span className="font-mono tabular-nums text-indigo-300 font-semibold">
                    {pct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={localWeights[item.key]}
                  onChange={(e) =>
                    setLocalWeights((prev) => ({
                      ...prev,
                      [item.key]: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>
            );
          })}
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-2.5 rounded-lg border border-red-500/30 bg-red-500/10 text-xs text-red-300"
          >
            {error}
          </div>
        )}
      </div>

      {/* Recommendations List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-white">
            {showAll20 ? `All ${recommendations.length} Ranked Careers` : 'Top 5 Career Recommendations'}
          </h3>
          <button
            type="button"
            onClick={() => setShowAll20((v) => !v)}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            {showAll20 ? 'Show Top 5 Only' : `View All ${recommendations.length} Roles`}
          </button>
        </div>

        {displayed.map((rec, idx) => {
          const isOpen = expandedRoleId === rec.roleId;
          return (
            <div
              key={rec.roleId}
              className="rounded-xl border border-slate-800/80 bg-[#0C1220] overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedRoleId(isOpen ? '' : rec.roleId)}
                className="w-full px-6 py-5 text-left flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-800/20 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-mono tabular-nums text-xs text-slate-500">
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                    <h4 className="font-display text-lg font-bold text-white truncate">
                      {rec.jobTitle}
                    </h4>
                    <span className="text-xs text-slate-500 whitespace-nowrap">
                      · {rec.experienceLevel}
                    </span>
                  </div>
                  <p className="text-sm text-slate-400 mt-1 line-clamp-2">{rec.explanation}</p>
                </div>

                <div className="flex items-center gap-6 shrink-0">
                  <div className="text-right">
                    <div className="font-mono tabular-nums text-2xl font-bold text-indigo-300">
                      {rec.matchPercentage}%
                    </div>
                    <div className="text-xs text-slate-500">
                      Readiness <span className="font-mono tabular-nums">{rec.readinessScore}%</span>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-5 h-5 text-slate-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-500" />
                  )}
                </div>
              </button>

              {isOpen && (
                <div className="px-6 pb-6 pt-4 border-t border-slate-800/80 space-y-6">
                  {/* Component Score Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    {[
                      { label: 'Required Skills', val: `${rec.breakdown.requiredSkillScore}%` },
                      { label: 'Preferred Skills', val: `${rec.breakdown.preferredSkillScore}%` },
                      { label: 'Education Fit', val: `${rec.breakdown.educationScore}%` },
                      { label: 'Projects & Interest', val: `${rec.breakdown.projectInterestScore}%` },
                      { label: 'TF-IDF Cosine', val: `${rec.breakdown.tfidfCosineScore}%` },
                    ].map((metric) => (
                      <div
                        key={metric.label}
                        className="p-3.5 rounded-lg bg-[#070B14] border border-slate-800/80"
                      >
                        <div className="text-[11px] text-slate-400">{metric.label}</div>
                        <div className="font-mono tabular-nums text-lg font-bold text-white mt-1">
                          {metric.val}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Evidence Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div className="space-y-3">
                      <div>
                        <div className="text-xs font-semibold text-emerald-400 mb-1">
                          Matched Required Skills ({rec.requiredSkillsMatched.length})
                        </div>
                        <p className="text-slate-200">
                          {rec.requiredSkillsMatched.join(' · ') || 'None verified yet'}
                        </p>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-indigo-400 mb-1">
                          Matched Preferred Skills ({rec.preferredSkillsMatched.length})
                        </div>
                        <p className="text-slate-300">
                          {rec.preferredSkillsMatched.join(' · ') || 'None verified yet'}
                        </p>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-400 mb-1">
                          Relevant Projects
                        </div>
                        <p className="text-slate-300">
                          {rec.relevantProjects.join(' · ') || 'No directly tagged projects yet'}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="text-xs font-semibold text-sky-400 mb-1">
                          Insufficient Profile Info (Required)
                        </div>
                        <p className="text-slate-300">
                          {rec.requiredSkillsUnverified.join(' · ') || 'All core skills verified'}
                        </p>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-400 mb-1">
                          Education Compatibility
                        </div>
                        <p className="text-slate-300">{rec.educationCompatibility.reason}</p>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-400 mb-1">
                          Key Strengths
                        </div>
                        <ul className="space-y-1 text-slate-300 text-xs">
                          {rec.strengths.map((s) => (
                            <li key={s}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>

                  {/* Direct Actions */}
                  <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectRole(rec.roleId, 'skill-gap')}
                      className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors"
                    >
                      Inspect Skill Gap Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRole(rec.roleId, 'roadmap')}
                      className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium transition-colors"
                    >
                      Generate Learning Roadmap
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRole(rec.roleId, 'simulator')}
                      className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 text-xs font-medium transition-colors"
                    >
                      Open in What-If Simulator
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
