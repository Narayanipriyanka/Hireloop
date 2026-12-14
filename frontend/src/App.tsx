import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { LandingPage } from './components/landing/LandingPage';
import { LoginPage } from './components/auth/LoginPage';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { AnalyticsDashboard } from './components/analytics/AnalyticsDashboard';
import { RecruiterAssistant } from './components/chat/RecruiterAssistant';
import { ResumeScreening } from './components/screening/ResumeScreening';
import { JobComparison } from './components/jobs/JobComparison';
import { PipelineBoard } from './components/candidates/PipelineBoard';
import { ScheduleInterview } from './components/schedule/ScheduleInterview';
import { ScheduledInterviews } from './components/interviews/ScheduledInterviews';
import { ReviewForms } from './components/feedback/ReviewForms';
import { apiClient } from './services/apiClient';
import { Candidate, NavTab, Panelist, PipelineStage } from './types/recruitment';

function mapBackendCandidate(raw: any): Candidate {
  const rawScore = raw.overall_match_score ?? raw.score ?? raw.match_score ?? 0;
  const numScore = typeof rawScore === 'number' ? rawScore : Number(rawScore) || 0;
  const score = Math.round(numScore > 0 && numScore <= 1 ? numScore * 100 : numScore);
  return {
    id: String(raw.candidate_id || raw.id || raw.email || Math.random()),
    candidate_id: raw.candidate_id ? String(raw.candidate_id) : undefined,
    name: String(raw.full_name || raw.name || raw.candidate_name || 'Unknown Candidate'),
    role: String(raw.current_role || raw.role || raw.job_title || 'Candidate'),
    score,
    stage: (raw.pipeline_stage || raw.stage || 'New') as PipelineStage,
    summary: raw.summary ? String(raw.summary) : undefined,
    skills: Array.isArray(raw.skills) ? raw.skills : undefined,
    evidence: raw.evidence ? String(raw.evidence) : raw.summary ? String(raw.summary) : undefined,
    gaps: Array.isArray(raw.gaps) ? raw.gaps : undefined,
    questions: Array.isArray(raw.questions) ? raw.questions : undefined,
  };
}

function mapBackendPanelist(raw: any): Panelist {
  return {
    id: String(raw.panelist_id || raw.id || Math.random()),
    name: String(raw.name || 'Panelist'),
    role: String(raw.role || 'Interviewer'),
    email: raw.email ? String(raw.email) : undefined,
    availability: Array.isArray(raw.availability) ? raw.availability : undefined,
  };
}

export function App() {
  const [userEmail, setUserEmail] = useState<string | null>(() => localStorage.getItem('hr_user_email'));
  const [view, setView] = useState<'landing' | 'login' | 'app'>(() =>
    localStorage.getItem('hr_user_email') ? 'app' : 'landing'
  );
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = document.documentElement.dataset.theme;
    if (saved) return saved === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [panelists, setPanelists] = useState<Panelist[]>([]);
  const [analytics, setAnalytics] = useState<Record<string, unknown> | null>(null);
  const callbackHandledRef = useRef(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
  };

  const refreshData = useCallback(async () => {
    apiClient
      .getPipelineCandidates()
      .then((res) => {
        if (Array.isArray(res.candidates)) {
          setCandidates(res.candidates.map(mapBackendCandidate));
        }
      })
      .catch(() => {});

    apiClient
      .getPanelists()
      .then((res) => {
        if (Array.isArray(res.panelists)) {
          setPanelists(res.panelists.map(mapBackendPanelist));
        }
      })
      .catch(() => {});

    apiClient
      .getAnalyticsSummary()
      .then((res) => {
        setAnalytics(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    if (code && state && !callbackHandledRef.current) {
      callbackHandledRef.current = true;
      apiClient
        .completeCognitoCallback(code, state)
        .then((res) => {
          if (res.is_authenticated && res.email) {
            localStorage.setItem('hr_user_email', res.email);
            setUserEmail(res.email);
            setView('app');
            window.history.replaceState({}, document.title, window.location.pathname);
          }
        })
        .catch(() => {
          notify('Cognito sign-in verification failed');
        });
    }
  }, []);

  useEffect(() => {
    if (view === 'app') {
      refreshData();
    }
  }, [view, refreshData]);

  const handleLogin = (email: string) => {
    localStorage.setItem('hr_user_email', email);
    setUserEmail(email);
    setView('app');
  };

  const handleLogout = async () => {
    localStorage.removeItem('hr_user_email');
    setUserEmail(null);
    setView('landing');
    try {
      const { logout_url } = await apiClient.getCognitoLogoutUrl();
      if (logout_url) {
        window.location.href = logout_url;
      }
    } catch {
      // Fallback to local logout if Cognito logout URL is unavailable
    }
  };

  const handleShortlist = async (candidateId: string) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candidateId ? { ...c, stage: 'AI Shortlisted' } : c))
    );
    const cand = candidates.find((c) => c.id === candidateId);
    if (cand) notify(`${cand.name} shortlisted ⭐`);
    try {
      await apiClient.updateCandidateStage(candidateId, 'AI Shortlisted');
    } catch {
      // Ignore if offline
    }
  };

  const handleMoveStage = async (candidateId: string, stage: PipelineStage) => {
    setCandidates((prev) => prev.map((c) => (c.id === candidateId ? { ...c, stage } : c)));
    notify(`Moved to ${stage}`);
    try {
      await apiClient.updateCandidateStage(candidateId, stage);
    } catch {
      // Ignore if offline
    }
  };

  const handleAddPanelist = async (name: string, role: string, email?: string) => {
    const res = await apiClient.addPanelist(name, role, email);
    if (res.panelist) {
      setPanelists((prev) => [...prev, mapBackendPanelist(res.panelist)]);
      notify(`${name} added as panelist ✓`);
    }
  };

  const handleDeletePanelist = async (panelistId: string, name: string) => {
    await apiClient.deletePanelist(panelistId);
    setPanelists((prev) => prev.filter((p) => p.id !== panelistId));
    notify(`${name} removed from panelists`);
  };

  const handleScheduleBulk = async (
    candidateIds: string[],
    panelistIds: string[],
    slot: string,
    day: string
  ) => {
    const res = (await apiClient.scheduleBulkInterviews({
      candidate_ids: candidateIds,
      panelist_ids: panelistIds,
      slot,
      day,
    })) as {
      calendar_created?: boolean;
      invites_sent?: boolean;
      meet_link?: string | null;
      message?: string;
    };
    await refreshData();
    const msg = res.message || `Meet created (${res.meet_link || 'scheduled'}) ✓`;
    notify(msg);
    return res;
  };

  const filteredCandidates = searchQuery.trim()
    ? candidates.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.role.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : candidates;

  return (
    <>
      {view === 'landing' && (
        <LandingPage
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onGetStarted={() => setView('login')}
          onExploreDemo={() => {
            setView('login');
          }}
          onLiveDemoPipeline={() => {
            if (userEmail) {
              setView('app');
              setActiveTab('pipeline');
            } else {
              setView('login');
            }
          }}
        />
      )}

      {view === 'login' && (
        <LoginPage
          onLogin={handleLogin}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onBackToLanding={() => setView('landing')}
        />
      )}

      {view === 'app' && (
        <div className="app">
          <Sidebar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            onGoLanding={() => setView('landing')}
            onOpenSettings={() => notify('Settings: Workspace & blind screening preferences')}
          />
          <div className="main">
            <Header
              isDark={isDark}
              onToggleTheme={toggleTheme}
              onNotify={notify}
              userEmail={userEmail || 'User'}
              onLogout={handleLogout}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />

            {activeTab === 'overview' && (
              <AnalyticsDashboard
                candidates={filteredCandidates}
                panelists={panelists}
                analytics={analytics}
                userEmail={userEmail || 'Recruiter'}
                onAddPanelist={handleAddPanelist}
                onNavigate={setActiveTab}
                onNotify={notify}
              />
            )}

            {activeTab === 'assistant' && (
              <RecruiterAssistant
                onShortlistTop={() => {
                  filteredCandidates.slice(0, 3).forEach((c) => handleShortlist(c.id));
                }}
                onScheduleApproved={() => {
                  if (filteredCandidates[0]) {
                    handleMoveStage(filteredCandidates[0].id, 'Interview Scheduled');
                  }
                }}
                onNotify={notify}
              />
            )}

            {activeTab === 'screening' && (
              <ResumeScreening
                candidates={filteredCandidates}
                onShortlist={handleShortlist}
                onRefresh={refreshData}
                onNotify={notify}
              />
            )}

            {activeTab === 'jobs' && (
              <JobComparison candidates={filteredCandidates} onNavigate={setActiveTab} />
            )}

            {activeTab === 'pipeline' && (
              <PipelineBoard
                candidates={filteredCandidates}
                onMoveStage={handleMoveStage}
                onShortlist={handleShortlist}
              />
            )}

            {activeTab === 'schedule' && (
              <ScheduleInterview
                candidates={filteredCandidates}
                panelists={panelists}
                onAddPanelist={handleAddPanelist}
                onDeletePanelist={handleDeletePanelist}
                onScheduleBulk={handleScheduleBulk}
                onNotify={notify}
              />
            )}

            {activeTab === 'interviews' && (
              <ScheduledInterviews onGoSchedule={() => setActiveTab('schedule')} />
            )}

            {activeTab === 'feedback' && (
              <ReviewForms
                candidates={filteredCandidates}
                panelists={panelists}
                userEmail={userEmail || 'hr@hireloop.local'}
                onNotify={notify}
                onNavigateToPanelists={() => setActiveTab('schedule')}
                onShortlistCandidate={(cid) => {
                  handleMoveStage(cid, 'AI Shortlisted');
                  notify('Candidate shortlisted based on panel review ✓');
                }}
              />
            )}
          </div>
        </div>
      )}

      {view === 'app' && activeTab !== 'assistant' && (
        <button
          type="button"
          onClick={() => setActiveTab('assistant')}
          aria-label="Open AI Copilot"
          title="Open AI Copilot"
          style={{
            position: 'fixed',
            right: 24,
            bottom: 24,
            width: 54,
            height: 54,
            borderRadius: '50%',
            border: 'none',
            background: 'linear-gradient(135deg, var(--ac), var(--ac2))',
            color: '#fff',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            boxShadow: '0 12px 28px rgba(109, 94, 248, 0.38)',
            zIndex: 60,
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-3px) scale(1.04)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0) scale(1)';
          }}
        >
          <Sparkles size={22} />
        </button>
      )}

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

export default App;
