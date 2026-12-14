import { useEffect, useState } from 'react';
import { CheckSquare, Square, ExternalLink, Clock } from 'lucide-react';
import type { JobRole, RoadmapResponse, StudentProfile } from '../types';
import { api, isSafeHttpUrl } from '../services/api';

interface LearningRoadmapPageProps {
  profile: StudentProfile;
  roles: JobRole[];
  selectedRoleId: string;
  onSelectRoleId: (roleId: string) => void;
}

export function LearningRoadmapPage({
  profile,
  roles,
  selectedRoleId,
  onSelectRoleId,
}: LearningRoadmapPageProps) {
  const [roadmap, setRoadmap] = useState<RoadmapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getLearningRoadmap(profile, selectedRoleId)
      .then((res) => {
        if (active) setRoadmap(res);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to generate learning roadmap.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [profile, selectedRoleId, retryCount]);

  const toggleStep = async (resourceId: string, skill: string, currentCompleted: boolean) => {
    if (!roadmap) return;
    setTogglingId(resourceId);
    setError('');
    const nextCompleted = !currentCompleted;
    try {
      await api.updateRoadmapProgress({
        roleId: roadmap.roleId,
        resourceId,
        skill,
        completed: nextCompleted,
      });
      setRoadmap((prev) => {
        if (!prev) return prev;
        const steps = prev.steps.map((s) =>
          s.resourceId === resourceId ? { ...s, completed: nextCompleted } : s
        );
        return {
          ...prev,
          steps,
          completedSteps: steps.filter((s) => s.completed).length,
        };
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save progress update.');
    } finally {
      setTogglingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 rounded-xl border border-slate-800 bg-[#0C1220] text-sm text-slate-400">
        Generating prerequisite-ordered learning roadmap...
      </div>
    );
  }

  if (error && !roadmap) {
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

  if (!roadmap) return null;

  const progressPct =
    roadmap.totalSteps > 0 ? Math.round((roadmap.completedSteps / roadmap.totalSteps) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Header & Role Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-800/80">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">
            Personalized Learning Roadmap · {roadmap.jobTitle}
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Prerequisite-ordered weekly phases backed by verified courses and portfolio projects.
          </p>
        </div>

        <select
          value={selectedRoleId}
          onChange={(e) => onSelectRoleId(e.target.value)}
          className="px-3.5 py-2 rounded-lg bg-[#0C1220] border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
        >
          {roles.map((r) => (
            <option key={r.roleId} value={r.roleId}>
              Goal: {r.jobTitle}
            </option>
          ))}
        </select>
      </div>

      {/* Progress Summary */}
      <div className="p-6 rounded-xl border border-slate-800/80 bg-[#0C1220] grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div>
          <div className="text-xs text-slate-400">Roadmap Completion</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-white mt-1">
            {progressPct}%{' '}
            <span className="text-sm font-normal text-slate-400">
              ({roadmap.completedSteps}/{roadmap.totalSteps} phases)
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-800 mt-3 overflow-hidden">
            <div
              className="h-full bg-indigo-500 rounded-full transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-400">Estimated Total Duration</div>
          <div className="font-mono tabular-nums text-2xl font-bold text-indigo-300 mt-1 flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-400" />
            <span>{roadmap.totalEstimatedWeeks} weeks</span>
          </div>
        </div>

        <div className="text-xs text-slate-400 leading-relaxed">
          Check off phases as you complete them—your learning progress is saved automatically to
          your CareerIQ account.
        </div>
      </div>

      {/* Phased Week-Wise List */}
      <div className="space-y-4">
        {roadmap.steps.map((step) => {
          const safeUrl = isSafeHttpUrl(step.resourceUrl) ? step.resourceUrl : null;
          return (
            <div
              key={step.resourceId}
              className={`p-6 rounded-xl border transition-colors ${
                step.completed
                  ? 'border-emerald-500/30 bg-[#0B161A]'
                  : 'border-slate-800/80 bg-[#0C1220]'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <button
                    type="button"
                    disabled={togglingId === step.resourceId}
                    onClick={() => toggleStep(step.resourceId, step.skill, Boolean(step.completed))}
                    aria-label={`Mark Phase ${step.phase} ${step.skill} as ${
                      step.completed ? 'incomplete' : 'complete'
                    }`}
                    className="mt-0.5 text-slate-400 hover:text-indigo-400 transition-colors shrink-0"
                  >
                    {step.completed ? (
                      <CheckSquare className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </button>

                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-mono tabular-nums font-semibold text-indigo-400">
                        Phase {step.phase} · {step.weekRange}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span
                        className={
                          step.priority === 'Critical'
                            ? 'text-amber-400 font-medium'
                            : 'text-slate-400'
                        }
                      >
                        {step.priority} Priority
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-slate-400">
                        {step.currentProficiency} → {step.targetProficiency}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                      <span className="text-slate-400">
                        {step.difficulty} · {step.estimatedDuration}
                      </span>
                    </div>

                    <h3
                      className={`font-display text-lg font-bold ${
                        step.completed ? 'text-slate-400 line-through' : 'text-white'
                      }`}
                    >
                      {step.skill}: {step.courseName}
                    </h3>

                    <p className="text-sm text-slate-400">{step.statusReason}</p>

                    <div className="pt-2 text-xs text-slate-300">
                      <span className="font-semibold text-indigo-300">Practical Project: </span>
                      {step.practicalProject}
                    </div>
                  </div>
                </div>

                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-700 hover:border-indigo-500 text-xs font-medium text-slate-200 hover:text-white transition-colors whitespace-nowrap shrink-0 self-start"
                  >
                    <span>Open {step.resourceType}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
