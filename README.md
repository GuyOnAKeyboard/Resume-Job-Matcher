# Resume Job Matcher

Resume Job Matcher is a FastAPI service that accepts a PDF resume and a job
description, extracts structured information from both, and calculates how
closely they match.

## How matching works

1. The `/upload-details` endpoint extracts text from the uploaded PDF and
   cleans it.
2. A language model extracts resume details and job requirements into
   structured data.
3. The service generates embeddings for skills, experience, and job title
   sections using `sentence-transformers/all-MiniLM-L6-v2`.
4. It calculates cosine similarity for each section with non-empty embeddings.
5. It compares resume skills against the job's required skills. This hard-skill
   comparison is exact apart from case and surrounding whitespace.
6. The configured language model receives the section similarities, score
   components, and matched/missing skills. It returns a structured explanation
   and practical suggestions in `match_analysis`.
7. It calculates `overall_match_score` as an equal-weight blend of semantic
   similarity and required-skill overlap:

   `score = (average semantic similarity * 0.5 + required-skill overlap * 0.5) * 100`

   Negative cosine similarities are treated as zero for the blended score.
   The individual cosine similarities and skill-overlap details are also
   included in the response. Preferred skills contribute to the skills
   embedding but are not counted in the hard-skill overlap.

## Requirements

- Python 3.13 or 3.14
- [uv](https://docs.astral.sh/uv/)
- Node.js 20.9 or later and npm for the web interface
- Either a running Ollama instance with the configured model, or a Google
  Generative AI API key supplied through the `GOOGLE_API_KEY` environment
  variable

The application uses `qwen2.5:7b` as its default Ollama model and
`gemini-2.5-flash-lite` as its default Gemini model. These can be overridden
with `OLLAMA_MODEL` and `GEMINI_MODEL`. If Gemini quota is reached, the
application switches to Ollama.

## Setup and run

Install the project dependencies:

```powershell
uv sync
```

Configure any required environment variables outside source control. For
example, provide `GOOGLE_API_KEY` through your environment or a local `.env`
file. Do not commit credentials.

Start the API:

```powershell
uv run uvicorn main:app --reload
```

The API is available at `http://127.0.0.1:8000`. Interactive API
documentation is available at `http://127.0.0.1:8000/docs`.

## API

### `POST /upload-details`

Send a `multipart/form-data` request with:

- `resume`: a PDF file (maximum 10 MB)
- `job_description`: non-empty job description text

The response includes `hard_skill_overlap` details, the weighted
`overall_match_score`, and an LLM structured explanation in `match_analysis`.
Raw cosine values and embedding vectors are used internally but are not
returned. The analysis fields are
`overall_assessment`, `semantic_similarity_analysis`, `strengths`,
`skill_gaps`, and `suggestions`.

### Other endpoints

- `GET /`: welcome message
- `GET /health`: health status

## Next.js user interface

Start the FastAPI server from the project root:

```powershell
uv run uvicorn main:app --reload
```

In another terminal, install and start the TypeScript frontend:

```powershell
Set-Location frontend
npm ci
npm run dev
```

Open `http://localhost:3000`. The interface accepts a PDF resume and job
description, then displays the match score, score components, matched and
missing skills, and structured AI analysis.

The frontend sends requests through its `/api/match` route, which forwards
them to the FastAPI `/upload-details` endpoint. By default, the API is expected
at `http://127.0.0.1:8000`. Set `RESUME_MATCHER_API_URL` in the frontend
environment to use a different backend URL. The resume, job description, and
latest report are saved in the browser's IndexedDB so a refresh restores the
draft. Use "Clear saved draft" to delete that local data.
