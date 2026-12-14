# AI Resume Screening — Frontend

Independent React + TypeScript + Vite frontend application.

## Component Hierarchy
- `src/components/layout/` — `Sidebar.tsx`, `Header.tsx`
- `src/components/analytics/` — `AnalyticsDashboard.tsx`
- `src/components/candidates/` — `CandidateSearch.tsx`
- `src/components/jobs/` — `JobComparison.tsx`
- `src/components/chat/` — `RecruiterAssistant.tsx`
- `src/services/apiClient.ts` — Typed REST client
- `src/types/recruitment.ts` — Domain types

## Local Development
```bash
npm install
npm run dev
```

## Independent Deployment
- **Container**: `docker build -t ai-resume-frontend . && docker run -p 80:80 ai-resume-frontend`
- **Terraform**: See `terraform/` for static/cloud hosting.
