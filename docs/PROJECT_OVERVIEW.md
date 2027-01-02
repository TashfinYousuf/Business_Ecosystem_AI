# Trade Wolf OS — Business Ecosystem AI — Project Overview

## Product scope
A multi-domain business operations platform with a FastAPI core API, domain engines, agent runtime, AI gateway, PostgreSQL migrations, workers and a Next.js web frontend. Existing docs include architecture, security, database, payment and feature-parity audits.

## Technology and dependencies
Backend dependencies are pinned in backend/requirements.txt, including FastAPI, Pydantic, PyJWT, psycopg2-binary and Uvicorn. Frontend is under frontend/web with its own package.json. PostgreSQL schema migrations are under backend/database/migrations.

## Repository map
`backend/core-api/` (API, auth, DB, domain and routes); `backend/ai-engine/`; `backend/agent-runtime/`; `backend/database/migrations/`; `backend/tests/`; `frontend/web/`; `docs/audit/`.

## Development commands
Backend install: `pip install -r backend/requirements.txt`. Inspect backend/core-api/main.py for the ASGI entrypoint and confirm the exact module path before starting. Frontend: `cd frontend/web && npm install && npm run dev`; use package.json scripts as authority. Tests: run `pytest backend/tests` from repository root.

## Testing and quality assurance
Pytest suite exists under backend/tests. Run the suite in a disposable environment with test database and provider mocks; inspect backend/docs/quality/RELEASE_READINESS.md and route QA matrix for additional project gates.

## Security architecture and operational risks
The repository contains prior security audit artifacts and a database backup artifact. Treat audit artifacts as sensitive, verify no credentials or customer data are tracked, protect payment/ledger operations with idempotency and reconciliation, enforce tenant scoping and role authorization, and keep legacy routes behind explicit policy. Never use backup DB artifacts as live deployment data.

## Deployment and operations
Use checked-in deployment manifests only as configuration declarations. Verify the actual hosting project, environment variables, persistent storage, health checks, backups, observability and rollback path before claiming deployment. Keep credentials out of Git and use separate development, staging and production secrets.

## Documentation truth standard
This document summarizes the inspected source and manifests. It is not a security certification or production-readiness attestation. Distinguish implemented, tested, merged, deployed and live-verified. Update this file whenever API contracts, dependencies, data models, deployment topology or security controls change.
