# Infrastructure & Deployment

This directory holds the cloud deployment and Infrastructure as Code (IaC) configuration for the **Hireloop** monorepo. Both `frontend/` and `backend/` are independently deployable while sharing a single repository.

## Structure

- `infra/terraform/backend/` — Backend Terraform configuration (`main.tf`, `variables.tf`, `outputs.tf`)
- `infra/terraform/frontend/` — Frontend Terraform configuration (`main.tf`, `variables.tf`, `outputs.tf`)

## App-Level Containers & CI/CD

- **Backend (`backend/`)**: `backend/Dockerfile`, `backend/.github/workflows/`
- **Frontend (`frontend/`)**: `frontend/Dockerfile`, `frontend/.github/workflows/`

## Independent Run & Deploy

- Backend runs on FastAPI (`uvicorn api.main:app --port 8000`) and can be containerized and deployed independently.
- Frontend builds static assets (`npm run build` -> `dist/`) and can be served via Nginx/CDN/container independently.
