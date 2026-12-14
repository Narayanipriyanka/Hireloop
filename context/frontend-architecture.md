# Frontend Architecture (`frontend/src/`)

## Component Hierarchy
- `App.tsx`: Root state (`view`: `'landing' | 'login' | 'app'`, `activeTab`, `candidates`, `panelists`, `analytics`, `isDark`, `toast`). Handles Cognito callback/logout and independent non-blocking data fetching (`refreshData`).
- `components/landing/LandingPage.tsx`: Public marketing/demo landing page.
- `components/auth/LoginPage.tsx`: Cognito Google sign-in + work email form.
- `components/layout/`:
  - `Sidebar.tsx`: Navigation tabs (`overview`, `assistant`, `screening`, `jobs`, `pipeline`, `schedule`).
  - `Header.tsx`: Search input, theme toggle, notifications, Cognito sign-out, user avatar.
- `components/analytics/AnalyticsDashboard.tsx`: KPI sparklines, hiring funnel, AI insight, top candidates, and **Panelists** card with **Add panelist** form.
- `components/chat/RecruiterAssistant.tsx`: AI Copilot chat, quick prompts, `MediaRecorder` voice input, streaming status, `final_answer` display.
- `components/screening/ResumeScreening.tsx`: JD upload/text + multi-resume upload + ranked candidate list.
- `components/jobs/JobComparison.tsx`: Top 3 real candidates comparison + dynamic AI verdict.
- `components/candidates/PipelineBoard.tsx`: 5-column Kanban + slide-over scorecard drawer.
- `components/schedule/ScheduleInterview.tsx`: Candidate chips, **Add panelist** form, 3-day availability grid, bulk Meet booking + persistent green/red status banner.
- `components/common/HireloopUI.tsx`: `HireloopLogo`, `Avatar`, `PanelistPic`, `ScoreRing`, `Sparkline`.
- `services/apiClient.ts`: Typed HTTP client for all `/api/v1/*` endpoints.
