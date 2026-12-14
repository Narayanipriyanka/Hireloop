# Backend Architecture (`backend/`)

## Directory Structure
- `backend/api/main.py`: FastAPI application, CORS, all `/api/v1/*` endpoints, `_compute_panelist_calendar_availability`, `schedule_bulk_interviews`, `assistant_chat`, etc.
- `backend/agents/planner/`:
  - `planner_agent.py`: Classifies `OperationIntent` and builds `PlannedTask` DAGs.
  - `supervisor_agent.py`: Executes `PlannedTask`s, handles dependencies (e.g., injecting `candidate_id` from `t1_resolve` into `t2_contact`, `proposal_id` into `create_interview_event`, `to_email`/`subject`/`body` into `send_custom_candidate_email`).
- `backend/workflows/recruitment_operations/`:
  - `operations_workflow.py`: LangGraph workflow (`_node_plan` -> `_node_execute` -> `_node_finalize`). `_node_finalize` formats `final_answer`, unwrapping `contact` and filtering by `requested_fields`.
- `backend/mcp_servers/`:
  - `recruitment_server.py`: `resolve_candidate_identity`, `get_candidate_contact`, `list_jobs`, etc.
  - `calendar_server.py` & `email_server.py`: Calendar and email MCP tools.
- `backend/services/`:
  - `db_service.py`: SQLite persistence (`candidates`, `evaluations`, `panelists`, `interview_proposals`, `pending_approvals`).
  - `google_calendar_service.py`: `GoogleCalendarService(db_service, oauth_service, user_id)` for `check_availability`, `prepare_interview_proposal`, `create_interview_event`.
  - `google_oauth_service.py`: `GoogleOAuthService()` for OAuth token management.
  - `email_service.py`: `EmailService._send_via_smtp(...)` for sending emails.
