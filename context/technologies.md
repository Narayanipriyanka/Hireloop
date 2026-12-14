# Technologies & Stack

## Frontend (`frontend/`)
- **Framework**: React 18 + TypeScript + Vite
- **Icons**: `lucide-react`
- **Fonts**: `Sora` (headings) and `Inter` (body) via Google Fonts
- **Styling**: Custom CSS design system in `frontend/src/styles/theme.css` (light/dark mode via `data-theme`)
- **Voice**: Browser `navigator.mediaDevices.getUserMedia` + `MediaRecorder`

## Backend (`backend/`)
- **API Framework**: FastAPI + Uvicorn
- **Agent Orchestration**: LangGraph (`RecruitmentOperationsWorkflow`, `ScreeningWorkflow`)
- **Tooling Protocol**: MCP (`recruitment_server.py`, `calendar_server.py`, `email_server.py`)
- **Databases**:
  - SQLite (`DatabaseService`) for candidates, evaluations, jobs, panelists, interview proposals, and pending approvals
  - ChromaDB for vector embeddings / RAG over resumes
- **External Integrations**:
  - **AWS Cognito**: OAuth2 login, callback, and logout
  - **Google Calendar API v3**: FreeBusy availability checks & Google Meet event creation
  - **SMTP / Gmail**: Interview & shortlist email notifications
