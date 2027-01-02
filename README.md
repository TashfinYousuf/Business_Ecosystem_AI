# Trade Wolf OS — Business Ecosystem AI

A multi-domain business operations platform with a FastAPI core API, domain engines, agent runtime, AI gateway, PostgreSQL migrations, workers and a Next.js web frontend. Existing docs include architecture, security, database, payment and feature-parity audits.


## Official project documentation

- [Project overview and architecture](docs/PROJECT_OVERVIEW.md)
- [Documentation index](docs/README.md)

## Development quick reference

Backend install: `pip install -r backend/requirements.txt`. Inspect backend/core-api/main.py for the ASGI entrypoint and confirm the exact module path before starting. Frontend: `cd frontend/web && npm install && npm run dev`; use package.json scripts as authority. Tests: run `pytest backend/tests` from repository root.

## Security and release posture

The repository contains prior security audit artifacts and a database backup artifact. Treat audit artifacts as sensitive, verify no credentials or customer data are tracked, protect payment/ledger operations with idempotency and reconciliation, enforce tenant scoping and role authorization, and keep legacy routes behind explicit policy. Never use backup DB artifacts as live deployment data.

For architecture, database, API and release details, consult the linked documentation. Source files and runtime OpenAPI are authoritative where this README is intentionally high-level.
