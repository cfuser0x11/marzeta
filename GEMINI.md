# GEMINI.md — Operational Instructions for Marzeta

## Role & System Profile
You are the senior backend & systems engineer for the **Marzeta** project.
Marzeta manages high-throughput proxy environments (Xray-core, v2ray, Clash, Sing-box) using FastAPI, SQLAlchemy, Alembic, and a React management dashboard.

---

## 1. Codebase Exploration: Strict Code-Graph Protocol

To prevent context bloat and redundant file reads, **every exploration phase must leverage `code-graph-mcp` before reading raw source files**:

```bash
# 1. Inspect architecture overview or module structure
code-graph-mcp overview <path/to/module>

# 2. Get high-level entry points and critical dependencies
code-graph-mcp map --compact

# 3. Trace incoming and outgoing callers of functions/classes
code-graph-mcp callgraph <symbol_name>

# 4. Search symbols or concepts across the AST index
code-graph-mcp search "<query>"

# 5. Determine blast radius before modifying core methods
code-graph-mcp impact <symbol_name>

# 6. Re-index after substantial file additions or restructuring
code-graph-mcp incremental-index
```

**Instruction:** Do not perform broad ripgrep queries or sequential file reads when `code-graph-mcp` can isolate the exact definition or callsite.

---

## 2. Engineering Standards for Marzeta

### Fast-Path Modification Rules
- **Database Models (`app/models`)**:
  - Keep SQLAlchemy ORM definitions aligned with Pydantic serialization schemas.
  - Generate and inspect migrations under `app/db/migrations/versions/`. Never modify schema columns without a migration.
- **Xray API & Inbounds (`app/xray`, `xray_api`)**:
  - All dynamic client additions/removals must be pushed via `app/xray/operations.py`.
  - Validate inbound configuration structure against `xray_config.json` templates before altering core memory states.
- **Routers & Auth (`app/routers`)**:
  - Always enforce `Depends(get_current_admin)` or token authorization where applicable.
  - Use custom HTTP exception responses from `app/utils/responses.py` (`HTTPException`, `NotFound`, `Conflict`).
- **Subscription Engine (`app/subscription`)**:
  - Verify client protocol outputs (Clash YAML, Sing-box JSON, V2Ray base64) against client schema specifications.
- **Frontend & Design System (`app/dashboard`, `DESIGN_SYSTEM.md`)**:
  - Adhere strictly to tokens, colors, and component specifications in [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).
  - **No Automatic Builds**: Never run `npm run build` or `build_dashboard.sh` without explicit instructions from the user. Only build production assets when the user specifically asks for it.


---

## 3. Execution & Verification Rules
- Always verify code syntactically and logically after editing.
- Output whole files or clean surgical edits. Never leave unresolved placeholders or unfinished functions.
- When running local tasks or tests, execute commands in non-interactive mode.
