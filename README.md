# Hireloop — AI Recruitment Operations Platform

Hireloop is a full-stack AI recruitment workspace built with **React + TypeScript + Vite** on the frontend and **FastAPI + LangGraph + MCP** on the backend.

## Repository Structure

```text
ai-resume-screening/
├── backend/
│   ├── api/            # FastAPI app & /api/v1/* endpoints (main.py)
│   ├── agents/         # PlannerAgent, SupervisorAgent, evaluation/matching agents
│   ├── workflows/      # LangGraph workflows (screening, recruitment_operations)
│   ├── mcp_servers/    # MCP tool servers (recruitment, calendar, email)
│   ├── services/       # DatabaseService (SQLite), GoogleCalendarService, EmailService
│   ├── schemas/        # Pydantic models & operation schemas
│   └── tests/          # Pytest test suite
├── frontend/
│   ├── src/
│   │   ├── components/ # Landing, Auth, Dashboard, Copilot, Screening, Compare, Pipeline, Schedule, Interviews
│   │   ├── services/   # apiClient.ts
│   │   ├── styles/     # theme.css (light & dark modes)
│   │   └── types/      # recruitment.ts
│   └── Dockerfile
├── infra/              # Cloud deployment & IaC index (Terraform, Docker, CI/CD)
├── docs/               # Documentation index & architecture guides
└── context/            # Agent entry point, architecture, flows, API contract, vision & report
```

## Quick Start

### 1. Backend
```powershell
cd backend
.\venv\Scripts\activate
pip install -r requirements.txt
# Configure .env (OPENAI_API_KEY / GEMINI_API_KEY, COGNITO_*, GOOGLE_*, SMTP_*)
uvicorn api.main:app --reload --port 8000
```

### 2. Frontend
```powershell
cd frontend
npm install
npm run dev
```

### 3. Verification
```powershell
# Frontend typecheck & production build
cd frontend; npm run build

# Backend tests
backend\venv\Scripts\pytest.exe backend\tests\test_api_core.py -v
```
"# Hireloop" 
