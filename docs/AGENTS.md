# Repository Structure & Engineering Rules

This project follows a strict monorepo layout. All AI-assisted and manual changes must respect these rules:

## 1. Directory Boundaries
- `frontend/` — All React + TypeScript + Vite UI code (`components/`, `services/`, `styles/`, `types/`). Never place backend or Python code here.
- `backend/` — All FastAPI + LangGraph + MCP server code (`api/`, `agents/`, `workflows/`, `mcp_servers/`, `services/`, `schemas/`, `rag/`, `ingestion/`, `migrations/`, `tests/`). Never place UI code here.
- `infra/` — All cloud deployment and IaC (`infra/terraform/backend/`, `infra/terraform/frontend/`).
- `docs/` — Central documentation index (`docs/README.md`) linking to `backend/docs/` and `context/`.
- `context/` — AIDLC context management files (`project-overview.md`, `backend-architecture.md`, `frontend-architecture.md`, `api-contract.md`, `flows.md`, `vision-and-market.md`).
- `.github/workflows/deploy.yml` — Single unified CI/CD pipeline for the entire monorepo.

## 2. Development & Verification Rules
1. Keep frontend and backend independently runnable and deployable.
2. Keep pages thin; move reusable UI into `frontend/src/components/` grouped by feature/layout/shared.
3. Work in small, committed steps so every change is traceable.
4. Before accepting changes, verify:
   - Frontend: `cd frontend; npm run build`
   - Backend: `cd backend; .\venv\Scripts\python.exe -m pytest tests\test_api_core.py -v`
