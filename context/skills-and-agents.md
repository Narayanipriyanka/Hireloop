# Skills & Agent Guidelines

## Agent Roles
1. **Frontend Agent**:
   - Owns `frontend/src/` (`React`, `TypeScript`, `theme.css`, `apiClient.ts`).
   - Never hardcode mock data or mock fallbacks.
   - Always verify changes with `cd frontend; npm run build` (`tsc && vite build`).
2. **Backend Agent**:
   - Owns `backend/` (`FastAPI`, `LangGraph`, `MCP servers`, `services/`).
   - Always check constructor signatures (e.g. `GoogleCalendarService(db_service=..., oauth_service=..., user_id=...)` vs `GoogleOAuthService()`).
   - Always verify changes with `backend\venv\Scripts\python.exe -m py_compile <modified_files>`.

## Bug-Fixing Checklist
1. Read `context/flows.md` and `context/api-contract.md` first.
2. Check if the issue is a **field mapping** mismatch (`full_name` vs `name`, `contact` nesting, `final_answer`).
3. Check **Windows compatibility** (e.g., avoid `%-d` in `strftime`).
4. Check **Google Calendar permissions** (`calendar_id="primary"` for creating events, `attendees` for inviting panelists/candidates).
5. Run `npm run build` (frontend) or `py_compile` (backend) after every fix.
