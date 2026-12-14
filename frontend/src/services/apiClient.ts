/// <reference types="vite/client" />

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

function getAuthHeaders(): Record<string, string> {
  const email = typeof window !== 'undefined' ? localStorage.getItem('hireloop_user_email') : null;
  return {
    'X-User-Id': email || 'hr-recruiter',
    'X-User-Role': 'HR_RECRUITER',
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders(), ...(init?.headers || {}) },
      signal: controller.signal,
      ...init,
    });
    if (!response.ok) {
      let detail = `API error ${response.status}: ${response.statusText}`;
      try {
        const errBody = await response.json();
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {}
      throw new Error(detail);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const apiClient = {
  health: () => request<{ status: string }>('/health'),
  getAnalyticsSummary: () => request<Record<string, unknown>>('/api/v1/analytics/summary'),
  listJobs: () => request<{ count: number; jobs: unknown[] }>('/api/v1/jobs'),
  compareJobCandidates: (jobId: string) =>
    request<Record<string, unknown>>(`/api/v1/jobs/${encodeURIComponent(jobId)}/compare`),
  searchCandidates: (params: { name?: string; skills?: string; min_score?: number }) => {
    const query = new URLSearchParams();
    if (params.name) query.set('name', params.name);
    if (params.skills) query.set('skills', params.skills);
    if (params.min_score !== undefined) query.set('min_score', String(params.min_score));
    return request<{ count: number; candidates: unknown[] }>(`/api/v1/candidates/search?${query.toString()}`);
  },
  assistantChat: (prompt: string) =>
    request<{ status: string; result: unknown }>('/api/v1/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    }),
  assistantChatStream: async (prompt: string, onStatus: (msg: string) => void) => {
    const response = await fetch(`${API_BASE_URL}/api/v1/assistant/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
      body: JSON.stringify({ prompt }),
    });
    if (!response.ok || !response.body) {
      throw new Error(`API error ${response.status}: ${response.statusText}`);
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult: unknown = null;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const evt = JSON.parse(line.slice(6));
        if (evt.type === 'status' && evt.message) {
          onStatus(evt.message);
        } else if (evt.type === 'result') {
          finalResult = evt.result;
        } else if (evt.type === 'error') {
          throw new Error(evt.message || 'Stream error');
        }
      }
    }
    return { status: 'ok', result: finalResult };
  },
  transcribeAudio: async (audioBlob: Blob) => {
    const form = new FormData();
    form.append('file', audioBlob, 'recording.webm');
    const response = await fetch(`${API_BASE_URL}/api/v1/assistant/transcribe`, {
      method: 'POST',
      body: form,
    });
    if (!response.ok) {
      let detail = `API error ${response.status}: ${response.statusText}`;
      try {
        const errBody = await response.json();
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {}
      throw new Error(detail);
    }
    return response.json() as Promise<{ status: string; text: string; language: string }>;
  },
  screenResumes: async (jobTitle: string, jobDescription: string, files: File[]) => {
    const form = new FormData();
    form.append('job_title', jobTitle);
    form.append('job_description', jobDescription);
    files.forEach((file) => form.append('files', file));
    const response = await fetch(`${API_BASE_URL}/api/v1/resumes/screen`, {
      method: 'POST',
      body: form,
    });
    if (!response.ok) {
      let detail = `API error ${response.status}: ${response.statusText}`;
      try {
        const errBody = await response.json();
        if (errBody?.detail) detail = String(errBody.detail);
      } catch {}
      throw new Error(detail);
    }
    return response.json();
  },
  getCognitoLoginUrl: () => request<{ authorize_url: string }>('/api/v1/auth/login-url'),
  completeCognitoCallback: (code: string, state: string) =>
    request<{ status: string; email: string; role: string; is_authenticated: boolean }>(
      '/api/v1/auth/callback',
      {
        method: 'POST',
        body: JSON.stringify({ code, state }),
      }
    ),
  getCognitoLogoutUrl: () => request<{ logout_url: string }>('/api/v1/auth/logout-url'),
  getPipelineCandidates: () =>
    request<{ status: string; candidates: any[] }>('/api/v1/pipeline/candidates'),
  updateCandidateStage: (candidateId: string, stage: string) =>
    request<{ status: string; candidate_id: string; stage: string }>(
      `/api/v1/candidates/${encodeURIComponent(candidateId)}/stage`,
      {
        method: 'POST',
        body: JSON.stringify({ stage }),
      }
    ),
  getPanelists: () =>
    request<{ status: string; panelists: any[] }>('/api/v1/panelists'),
  getScheduledInterviews: () =>
    request<{ status: string; interviews: any[] }>('/api/v1/interviews/scheduled'),
  addPanelist: (name: string, role: string, email?: string) =>
    request<{ status: string; panelist: any }>('/api/v1/panelists', {
      method: 'POST',
      body: JSON.stringify({ name, role, email }),
    }),
  deletePanelist: (panelistId: string) =>
    request<{ status: string; deleted: string }>(`/api/v1/panelists/${encodeURIComponent(panelistId)}`, {
      method: 'DELETE',
    }),
  scheduleBulkInterviews: (payload: {
    candidate_ids: string[];
    panelist_ids: string[];
    slot: string;
    day: string;
  }) =>
    request<{ status: string; scheduled_count: number; meet_link: string }>(
      '/api/v1/interviews/schedule-bulk',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  sendFeedbackForm: (payload: {
    candidate_id: string;
    candidate_name: string;
    role?: string;
    panelist_name: string;
    panelist_email: string;
    hr_email: string;
    app_base_url?: string;
  }) =>
    request<{ status: string; id: string; token: string; form_url: string; email_sent: boolean }>(
      '/api/v1/feedback/send',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  getFeedbackForm: (token: string) =>
    request<Record<string, any>>(`/api/v1/feedback/form/${encodeURIComponent(token)}`),
  submitFeedbackForm: (
    token: string,
    payload: {
      technical_rating: number;
      communication_rating: number;
      problem_solving_rating: number;
      remarks: string;
      decision: 'strong_hire' | 'hire' | 'hold' | 'no_hire';
    }
  ) =>
    request<{ status: string; form: Record<string, any>; hr_notified: boolean }>(
      `/api/v1/feedback/submit/${encodeURIComponent(token)}`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    ),
  listFeedbackForms: () => request<{ forms: Record<string, any>[] }>('/api/v1/feedback/list'),
  remindPendingFeedback: (forceAll = false) =>
    request<{ status: string; reminded_count: number }>(
      `/api/v1/feedback/remind-pending?force_all=${forceAll}`,
      { method: 'POST' }
    ),
  getFeedbackAiSummary: (candidateId: string) =>
    request<{ candidate_id: string; summary: string; average_rating: number | null; panel_count: number }>(
      `/api/v1/feedback/ai-summary/${encodeURIComponent(candidateId)}`,
      { method: 'POST' }
    ),
};
