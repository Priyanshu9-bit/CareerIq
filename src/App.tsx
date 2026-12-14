import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import type {
  ActivityItem,
  AppView,
  AuthUser,
  CareerRecommendation,
  JobRole,
  ScoringWeights,
  StudentProfile,
} from './types';
import { api } from './services/api';
import { auth, logOut, signInWithGoogle } from './lib/firebase';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfileBuilderPage } from './pages/ProfileBuilderPage';
import { CareerAnalysisPage } from './pages/CareerAnalysisPage';
import { SkillGapPage } from './pages/SkillGapPage';
import { LearningRoadmapPage } from './pages/LearningRoadmapPage';
import { SimulatorPage } from './pages/SimulatorPage';
import { CareerComparisonPage } from './pages/CareerComparisonPage';
import { AssistantPage } from './pages/AssistantPage';
import { AdminPage } from './pages/AdminPage';

const DEFAULT_WEIGHTS: ScoringWeights = {
  requiredSkill: 60,
  preferredSkill: 20,
  education: 10,
  projectAndInterest: 10,
};

const VIEW_META: Record<AppView, { title: string; breadcrumb: string }> = {
  landing: { title: 'CareerIQ', breadcrumb: 'Home' },
  login: { title: 'Sign In', breadcrumb: 'Authentication' },
  register: { title: 'Get Started', breadcrumb: 'Authentication' },
  dashboard: { title: 'Student Dashboard', breadcrumb: 'CareerIQ / Overview' },
  profile: { title: 'Profile Builder', breadcrumb: 'CareerIQ / Profile & NLP Extraction' },
  analysis: { title: 'AI Career Analysis', breadcrumb: 'CareerIQ / Explainable Matching' },
  'skill-gap': { title: 'Skill Gap Dashboard', breadcrumb: 'CareerIQ / Skill Intelligence' },
  roadmap: { title: 'Learning Roadmap', breadcrumb: 'CareerIQ / Personalized Pathway' },
  simulator: { title: 'What-If Career Simulator', breadcrumb: 'CareerIQ / Scenario Modeling' },
  comparison: { title: 'Career Comparison', breadcrumb: 'CareerIQ / Multi-Role Matrix' },
  assistant: { title: 'AI Career Assistant', breadcrumb: 'CareerIQ / Contextual Advisor' },
  admin: { title: 'Admin Console', breadcrumb: 'CareerIQ / Administration' },
};

export default function App() {
  const [view, setView] = useState<AppView>('landing');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [completion, setCompletion] = useState(0);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [roles, setRoles] = useState<JobRole[]>([]);
  const [recommendations, setRecommendations] = useState<CareerRecommendation[]>([]);
  const [weights, setWeights] = useState<ScoringWeights>(DEFAULT_WEIGHTS);
  const [selectedRoleId, setSelectedRoleId] = useState<string>('ROLE-007');
  const [demoLoading, setDemoLoading] = useState(false);
  const [hydrating, setHydrating] = useState(false);

  const weightsRef = useRef<ScoringWeights>(weights);
  weightsRef.current = weights;

  const loadRoles = useCallback(async () => {
    const res = await api.getCareers();
    setRoles(res.roles);
  }, []);

  useEffect(() => {
    loadRoles().catch(() => {});
  }, [loadRoles]);

  const hydrateWorkspace = useCallback(async (authedUser: AuthUser, navigateToWorkspace = true) => {
    setHydrating(true);
    try {
      const [rolesRes, profileRes] = await Promise.all([api.getCareers(), api.getProfile()]);
      setRoles(rolesRes.roles);
      setProfile(profileRes.profile);
      setCompletion(profileRes.completion);
      setActivities(profileRes.activities);

      const analysis = await api.analyzeCareer(profileRes.profile, weightsRef.current);
      setRecommendations(analysis.allRecommendations);
      if (analysis.topFive[0]) {
        setSelectedRoleId(analysis.topFive[0].roleId);
      }

      setUser(authedUser);
      if (navigateToWorkspace) {
        setView((current) =>
          current === 'landing' || current === 'login' || current === 'register'
            ? 'dashboard'
            : current
        );
      }
    } finally {
      setHydrating(false);
    }
  }, []);

  // Restore active Firebase Auth session seamlessly on page load
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setRecommendations([]);
        return;
      }
      try {
        const session = await api.getMe();
        await hydrateWorkspace(session.user, false);
      } catch (err) {
        console.error('Failed to restore signed-in workspace:', err);
      }
    });
    return () => unsubscribe();
  }, [hydrateWorkspace]);

  const handleQuickDemoLogin = async () => {
    if (user && profile) {
      setView('dashboard');
      return;
    }
    setDemoLoading(true);
    try {
      await signInWithGoogle();
      const session = await api.getMe();
      await hydrateWorkspace(session.user, true);
    } catch {
      setView('login');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleProfileUpdated = async (nextProfile: StudentProfile, nextCompletion: number) => {
    setProfile(nextProfile);
    setCompletion(nextCompletion);
    const [analysis, profRes] = await Promise.all([
      api.analyzeCareer(nextProfile, weights),
      api.getProfile(),
    ]);
    setRecommendations(analysis.allRecommendations);
    setActivities(profRes.activities);
  };

  const handleConfirmUnverifiedSkill = async (skillName: string) => {
    if (!profile) return;
    const updated: StudentProfile = {
      ...profile,
      skills: [
        ...profile.skills,
        {
          name: skillName,
          canonical: skillName,
          category: 'Technical',
          proficiency: 'Intermediate',
          evidence: 'Confirmed by student in Skill Gap Dashboard',
        },
      ],
    };
    const res = await api.saveProfile(updated);
    await handleProfileUpdated(res.profile, res.completion);
  };

  const handleLogout = async () => {
    try {
      await logOut();
    } finally {
      setUser(null);
      setProfile(null);
      setRecommendations([]);
      setView('landing');
    }
  };

  const handleNavigate = (nextView: AppView) => {
    if (nextView === 'landing' || nextView === 'login' || nextView === 'register') {
      if ((nextView === 'login' || nextView === 'register') && user && profile) {
        setView('dashboard');
        return;
      }
      setView(nextView);
      return;
    }
    if (!user) {
      setView('login');
      return;
    }
    if (nextView === 'admin' && user.role !== 'admin') {
      setView('dashboard');
      return;
    }
    setView(nextView);
  };

  const handleSelectRoleAndGo = (roleId: string, targetView: AppView) => {
    setSelectedRoleId(roleId);
    handleNavigate(targetView);
  };

  if (view === 'landing') {
    return (
      <LandingPage
        onNavigate={handleNavigate}
        onQuickDemoLogin={handleQuickDemoLogin}
        demoLoading={demoLoading || hydrating}
        isSignedIn={Boolean(user && profile)}
      />
    );
  }

  if (view === 'login' || view === 'register' || !user || !profile) {
    return (
      <AuthPage
        mode={view === 'register' ? 'register' : 'login'}
        onAuthSuccess={(authedUser) => hydrateWorkspace(authedUser, true)}
        onNavigate={handleNavigate}
      />
    );
  }

  const meta = VIEW_META[view];
  const primaryAction =
    view === 'dashboard'
      ? { label: 'Update Profile', onClick: () => setView('profile') }
      : view === 'profile'
      ? { label: 'View AI Analysis', onClick: () => setView('analysis') }
      : { label: 'What-If Simulator', onClick: () => setView('simulator') };

  return (
    <AppShell
      user={user}
      currentView={view}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
      pageTitle={meta.title}
      breadcrumb={meta.breadcrumb}
      primaryAction={primaryAction}
    >
      {view === 'dashboard' && (
        <DashboardPage
          profile={profile}
          completion={completion}
          recommendations={recommendations}
          activities={activities}
          onNavigate={handleNavigate}
          onSelectRole={handleSelectRoleAndGo}
          onProfileReloaded={handleProfileUpdated}
        />
      )}

      {view === 'profile' && (
        <ProfileBuilderPage profile={profile} onProfileSaved={handleProfileUpdated} />
      )}

      {view === 'analysis' && (
        <CareerAnalysisPage
          profile={profile}
          recommendations={recommendations}
          weights={weights}
          onWeightsApplied={(w, recs) => {
            setWeights(w);
            setRecommendations(recs);
          }}
          onSelectRole={handleSelectRoleAndGo}
        />
      )}

      {view === 'skill-gap' && (
        <SkillGapPage
          profile={profile}
          roles={roles}
          selectedRoleId={selectedRoleId}
          onSelectRoleId={setSelectedRoleId}
          onConfirmSkill={handleConfirmUnverifiedSkill}
          onOpenRoadmap={(roleId) => handleSelectRoleAndGo(roleId, 'roadmap')}
        />
      )}

      {view === 'roadmap' && (
        <LearningRoadmapPage
          profile={profile}
          roles={roles}
          selectedRoleId={selectedRoleId}
          onSelectRoleId={setSelectedRoleId}
        />
      )}

      {view === 'simulator' && (
        <SimulatorPage
          profile={profile}
          roles={roles}
          weights={weights}
          selectedRoleId={selectedRoleId}
          onSelectRoleId={setSelectedRoleId}
        />
      )}

      {view === 'comparison' && (
        <CareerComparisonPage
          profile={profile}
          roles={roles}
          onSelectRole={handleSelectRoleAndGo}
        />
      )}

      {view === 'assistant' && <AssistantPage profile={profile} />}

      {view === 'admin' && user.role === 'admin' && (
        <AdminPage roles={roles} onRolesChanged={loadRoles} />
      )}
    </AppShell>
  );
}
