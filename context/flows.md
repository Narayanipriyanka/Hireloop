# End-to-End Application Flows

## 1. Authentication Flow (AWS Cognito)
1. User clicks **Continue with Google** on `LoginPage.tsx` -> calls `GET /api/v1/auth/login-url` -> redirects to Cognito `authorize_url`.
2. Cognito redirects back with `?code=...&state=...` -> `App.tsx` calls `POST /api/v1/auth/callback` -> stores `hr_user_email` in `localStorage` and opens the app.
3. Clicking **Sign out** clears `localStorage` and calls `GET /api/v1/auth/logout-url` -> redirects to Cognito logout.

## 2. Dashboard & Real-Time Data Loading
1. On entering `app` view, `App.tsx` calls `getPipelineCandidates()`, `getPanelists()`, and `getAnalyticsSummary()` **independently** (non-blocking) so candidates and stats render immediately.
2. HR can add panelists directly from **Dashboard** (`Add panelist`) or **Schedule Interview** (`Add panelist`) -> `POST /api/v1/panelists`.

## 3. Resume Screening Flow
1. HR enters Job Title, attaches JD PDF/text, and selects candidate resume files in `ResumeScreening.tsx`.
2. Clicking **Run AI screening** calls `POST /api/v1/resumes/screen` -> backend parses resumes, masks PII, scores against JD, and persists candidates/evaluations.
3. Frontend calls `refreshData()` to display the newly ranked real candidates.

## 4. AI Copilot & Approval Flow
1. HR types or speaks (via `MediaRecorder` -> `POST /api/v1/assistant/transcribe`) a prompt in `RecruiterAssistant.tsx`.
2. Frontend calls `POST /api/v1/assistant/chat/stream` (fallback `POST /api/v1/assistant/chat`).
3. Backend `PlannerAgent` -> `SupervisorAgent` -> `RecruitmentOperationsWorkflow`:
   - Resolves candidate identities (`t1_resolve`) and injects `candidate_id` into dependent tasks (`t2_contact`).
   - If human approval is needed (`PENDING_HUMAN_APPROVAL`), saves pending state in DB.
   - When HR replies `"approve"`, `main.py` rehydrates `TaskExecutionResult` objects and resumes execution.
   - `_node_finalize` unwraps `contact` and formats only `requested_fields` into `final_answer`.

## 5. Panelist Availability & Google Meet Scheduling Flow
1. `GET /api/v1/panelists` checks live Google Calendar FreeBusy for each panelist's email across the next 3 days (`10:00`–`17:00` IST).
2. HR selects candidates, panelists, day, and a common green (free) slot in `ScheduleInterview.tsx`.
3. Clicking **Create Google Meet & send invites** calls `POST /api/v1/interviews/schedule-bulk`:
   - Backend calls `prepare_interview_proposal(calendar_id="primary", duration_minutes=60, ...)` + `create_interview_event(...)`.
   - Sends panelist invite emails via `EmailService._send_via_smtp(...)`.
   - Updates candidate stage to `Interview Scheduled`.
   - Frontend refreshes data (marking the slot busy) and displays a persistent green/red status banner with the Meet link or exact error.
