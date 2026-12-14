# Frontend ↔ Backend API Contract

## Key Field Mappings
Backend DB columns differ from frontend UI names; `App.tsx` maps them via `mapBackendCandidate` and `mapBackendPanelist`:
- Candidate:
  - `id` ← `candidate_id || id || email`
  - `name` ← `full_name || name || candidate_name`
  - `role` ← `current_role || role || job_title`
  - `score` ← `overall_match_score ?? score ?? match_score` (scaled to 0–100)
  - `stage` ← `pipeline_stage || stage`
- Panelist:
  - `id` ← `panelist_id || id`
  - `availability` ← `string[]` (3 days × 7 slots: `'0'` = free, `'1'` = busy)

## Endpoints
| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/health` | Backend health check |
| `GET` | `/api/v1/auth/login-url` | Get Cognito OAuth authorize URL |
| `POST` | `/api/v1/auth/callback` | Exchange Cognito `code` + `state` |
| `GET` | `/api/v1/auth/logout-url` | Get Cognito logout URL |
| `GET` | `/api/v1/analytics/summary` | Dashboard KPI summary |
| `GET` | `/api/v1/jobs` | List all persisted job descriptions |
| `GET` | `/api/v1/jobs/{job_id}/compare` | Compare top candidates for a specific job |
| `GET` | `/api/v1/pipeline/candidates` | List all candidates with latest score & stage |
| `POST` | `/api/v1/candidates/{id}/stage` | Update candidate pipeline stage |
| `POST` | `/api/v1/resumes/screen` | Screen uploaded resumes against JD |
| `POST` | `/api/v1/assistant/chat/stream` | Stream AI Copilot status & `result` |
| `POST` | `/api/v1/assistant/chat` | Non-streaming AI Copilot (`result.final_answer`) |
| `POST` | `/api/v1/assistant/transcribe` | Transcribe voice audio (`multipart/form-data`) |
| `GET` | `/api/v1/panelists` | List panelists with live Google Calendar availability |
| `POST` | `/api/v1/panelists` | Create a new panelist (`name`, `role`, `email`) |
| `POST` | `/api/v1/interviews/schedule-bulk` | Create Calendar/Meet event, send invites, update stage |
