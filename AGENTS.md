# AGENTS.md — Guidelines for Working on Marzeta

## Project Overview
Marzeta is an automated proxy server management platform based on Marzban, featuring:
- **Core Backend**: FastAPI (Python 3.10+), SQLAlchemy (SQLite/MySQL), Alembic migrations, Pydantic models.
- **Node & Core Management**: Xray-core interaction via gRPC API, RPyC, and custom REST node agents.
- **Frontend Dashboard**: React, TypeScript, Vite, TailwindCSS.
- **Background Jobs & Automation**: APScheduler for traffic usage resets, limits enforcement, node statistics.
- **Telegram Bot**: Python-telegram-bot admin interface and system notifications.

---

## Codebase Navigation: Mandatory Code-Graph Workflow

Before inspecting or editing files across the repository, **always prioritize `code-graph-mcp`** over multiple sequential file reads or broad grepping.

| Objective | Preferred Tool / Command | Replaces |
|---|---|---|
| Module or directory structure | `code-graph-mcp overview <dir>` | Multiple `view_file` calls |
| High-level architecture & entry points | `code-graph-mcp map --compact` | Listing directories / reading README |
| Call hierarchy & function callers | `code-graph-mcp callgraph <symbol>` | Ripgrep + manual tracing |
| Semantic / concept discovery | `code-graph-mcp search "<query>"` | Brute-force text matching |
| Blast radius & dependency impact | `code-graph-mcp impact <symbol>` | Manual caller grep before refactoring |
| Index synchronization | `code-graph-mcp incremental-index` | Stale AST queries |

**Golden Rule**: Query `code-graph-mcp` first → identify target file → inspect only the necessary code block.

---

## Architectural Conventions & Rules

### 1. Database & Migrations (`app/db`, `alembic`)
- All database modifications must go through Alembic migrations (`alembic revision --autogenerate`).
- Never edit existing migration files in `app/db/migrations/versions/` once applied.
- Maintain schema parity between SQLite and MySQL environments.

### 2. Xray Core & Node Sync (`app/xray`)
- Inbounds and protocol templates are validated strictly against Xray-core specifications.
- Modifying active user credentials or protocols must go through `app/xray/operations.py` to maintain real-time sync with running cores.
- Treat node communication in `app/xray/node.py` as fallible network I/O: always catch connection timeouts and node API exceptions cleanly.

### 3. API Routers & Schemas (`app/routers`, `app/models`)
- Maintain Pydantic validation on all request and response payloads.
- Authentication tokens must be validated via `app/utils/jwt.py`.
- Do not bypass dependency injection for database sessions (`GetDB`).

### 4. Background Jobs & Concurrency (`app/jobs`, `app/utils/concurrency.py`)
- Background workers must use `safe_execute` to prevent uncaught exceptions from killing the scheduler thread.
- Threaded or async tasks writing to the database must manage session scopes explicitly.

### 5. Frontend Dashboard (`app/dashboard`) & Client Templates
- Adhere strictly to the design tokens, typography, and component specifications in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
- **No Automatic Builds**: Never run `npm run build` or `build_dashboard.sh` without explicit instructions from the user. Only build production assets when the user specifically asks for it.
- Keep API clients in sync with `app/models/` schema definitions.

