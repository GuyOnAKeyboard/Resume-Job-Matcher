# Matchwise frontend

The Next.js TypeScript interface lets a user upload a PDF resume, paste a job
description, and review the match score, skill overlap, and structured AI
analysis.

The resume, job description, and latest report are stored locally in the
browser's IndexedDB so they remain available after a refresh. Use "Clear saved
draft" to remove the locally stored data.

## Run locally

Start the FastAPI service from the repository root:

```powershell
uv run uvicorn main:app --reload
```

In another terminal:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open `http://localhost:3000`. The Next.js route at `/api/match` forwards the
upload to FastAPI's `/upload-details` endpoint. The backend defaults to
`http://127.0.0.1:8000`; set `RESUME_MATCHER_API_URL` if it is hosted elsewhere.

## Validation

```powershell
npm run lint
npm run build
```
