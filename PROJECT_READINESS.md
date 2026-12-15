# AI Code Reviewer & Interactive Tutor

## Project overview

AI Code Reviewer & Interactive Tutor is a web application for reviewing code,
explaining findings, estimating algorithmic complexity, and helping developers
learn through an interactive tutor.

## Implemented capabilities

- Code review for Python, JavaScript, and TypeScript
- Static analysis integrated with AI-generated explanations and suggestions
- Complexity estimates for time and space usage
- Interactive tutor chat
- Authentication, review history, and project management
- Docker-based development and deployment configuration

## Technology stack

- **Frontend:** Next.js 14, React 18, TypeScript, Tailwind CSS, Monaco Editor
- **Backend:** Python, FastAPI, SQLAlchemy, Pydantic
- **Services:** PostgreSQL, Redis, Google Gemini
- **Delivery:** Docker, Nginx, GitHub Actions

## Verification

The following checks passed in the current workspace:

| Check | Result |
| --- | --- |
| Backend tests (`pytest tests -q`) | 8 passed |
| Frontend type check (`npm run type-check`) | Passed |
| Frontend production build (`npm run build`) | Passed |

The backend tests use the mock AI provider and do not require a live Gemini API
key or a running PostgreSQL server. The frontend build validates compilation and
types, not live API connectivity.

## Readiness assessment

**Status: MVP ready for review and staging validation; not yet verified for
production launch.**

Before deploying, configure valid AI and OAuth credentials, PostgreSQL and Redis
services, production URLs, and strong secret values. The production dependency
audit reported four advisories (one critical, two high, and one moderate),
including a critical Next.js finding; upgrade and re-audit dependencies before
production release. NextAuth.js was updated to a patched version.

The backend CI runs Black, isort, Ruff, and tests. Mypy is deferred until the
legacy SQLAlchemy models are migrated to typed mappings. CI deployment jobs
currently contain placeholder deployment steps.

## Run locally

1. Copy `backend/.env.example` to `backend/.env` and configure the required
   values.
2. Copy `frontend/.env.example` to `frontend/.env.local`.
3. Start the supporting services from the `docker` directory with Docker Compose.
4. Install backend requirements and run `uvicorn app.main:app --reload` from
   `backend`.
5. Install frontend dependencies with `npm ci` and run `npm run dev` from
   `frontend`.

See [README.md](README.md) for additional setup and API details.

## Presentation

See [AI_Code_Reviewer_Presentation.pptx](AI_Code_Reviewer_Presentation.pptx)
for the project overview and verification summary.
