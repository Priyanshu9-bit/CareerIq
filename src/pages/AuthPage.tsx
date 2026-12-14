import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import type { AppView, AuthUser } from '../types';
import { api } from '../services/api';
import { signInWithGoogle } from '../lib/firebase';

interface AuthPageProps {
  mode: 'login' | 'register';
  onAuthSuccess: (user: AuthUser) => Promise<void>;
  onNavigate: (view: AppView) => void;
}

export function AuthPage({ mode, onAuthSuccess, onNavigate }: AuthPageProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      const session = await api.getMe();
      await onAuthSuccess(session.user);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError('Google sign-in window was closed before finishing. Click below to try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Your browser blocked the sign-in popup. Please allow popups for this site and try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col justify-between px-6 py-8">
      <div className="max-w-md w-full mx-auto my-auto">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to CareerIQ</span>
        </button>

        <div className="rounded-xl border border-slate-800 bg-[#0C1220] p-7 sm:p-8">
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-indigo-400 mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>CareerIQ Workspace Access</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              {mode === 'register' ? 'Get Started with CareerIQ' : 'Sign In to CareerIQ'}
            </h1>
            <p className="text-sm text-slate-400 mt-1.5 leading-relaxed">
              Sign in with your Google account to save your skill profile, inspect explainable career
              matches, track learning milestones, and run What-If career simulations.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 px-4 py-3 rounded-lg border border-red-500/30 bg-red-500/10 text-sm text-red-300"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.47-1.7 4.32-5.27 4.32-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.13 14.69 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.27z"
              />
            </svg>
            <span>{loading ? 'Signing in...' : 'Continue with Google'}</span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>

          <div className="mt-6 pt-6 border-t border-slate-800/80 space-y-3">
            <div className="text-xs font-medium text-slate-300">Included in your account:</div>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <span>Pre-populated starter profile you can edit or replace with your own resume</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <span>Saved skill profiles, career analyses, and roadmap progress across devices</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <span>Full access to 105 sample student benchmarks, 20 career roles, and AI Advisor</span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="text-center text-xs text-slate-600 mt-8">
        CareerIQ · Explainable Student Skill &amp; Career Intelligence
      </div>
    </div>
  );
}
