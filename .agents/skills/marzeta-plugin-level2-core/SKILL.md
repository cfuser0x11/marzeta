---
name: marzeta-plugin-level2-core
description: >
  Deep-dive guide for building Level 2 (Core) Marzeta plugins. Covers APScheduler
  background jobs (jobs.py), safe_execute, explicit DB session scoping, Xray-core
  operations and node I/O handling, concurrency locks, and strict security boundaries.
---

# Marzeta Plugin Level 2 — Core (Jobs, Xray & System Hooks)

Use this sub-skill when building a **Level 2 (`"type": "core"`, `"level": 2`)** plugin.
Level 2 inherits all Level 0 and Level 1 capabilities and grants access to Marzeta's `APScheduler` instance, Xray-core internals, and core system hooks.

---

## 1. Capability Scope & Load Priority

- **Inherited**: `theme`, `sub_themes`, `api`, `config`, `settings`, `ui`, `assets`.
- **Added at Level 2**:
  - `jobs.py` (or `tasks.py`): Background job registration via `setup_jobs(scheduler, plugin)`.
  - `core` capability flag: `PluginManager.get_load_order()` prioritizes Level 2 plugins before Level 1 and Level 0.
- **Restriction**: Never grant Level 2 unless the plugin actually runs background jobs or interacts with core/Xray internals.

---

## 2. Background Jobs (`jobs.py`)

`PluginManager.load_plugin_jobs()` imports `jobs.py` (or `tasks.py`) as `marzeta_plugin_<id>_jobs` and invokes `setup_jobs(scheduler, plugin)`.

### Required Patterns
1. **Wrap jobs with `safe_execute`** (`app/utils/concurrency.py`) so an uncaught exception never kills the scheduler thread.
2. **Manage DB sessions explicitly** using `with GetDB() as db:` (`app/db`). Never share a single ORM session across threads or jobs.
3. **Use the mandatory job ID prefix `plugin_<plugin_id>_`** (or `plugin_<plugin_id>`). When the plugin is disabled, `PluginManager.unload_plugin_jobs()` automatically removes all jobs matching that prefix.

```python
import logging
from app.db import GetDB, crud
from app.utils.concurrency import safe_execute

logger = logging.getLogger("uvicorn.error")


def sync_task(plugin):
    with GetDB() as db:
        # Perform periodic DB or core synchronization
        pass


def setup_jobs(scheduler, plugin):
    scheduler.add_job(
        safe_execute,
        "interval",
        minutes=15,
        args=[sync_task, plugin],
        id=f"plugin_{plugin.id}_sync",
        replace_existing=True,
    )
    logger.info(f"[Plugin:{plugin.id}] Registered background job plugin_{plugin.id}_sync")
```

---

## 3. Xray-Core & Node Integration Rules

When a Level 2 plugin interacts with Xray-core or remote nodes:
- **User/Protocol Sync**: Push active credential or inbound changes through `app/xray/operations.py` to keep running Xray cores in sync with the DB.
- **Fallible Node I/O**: Treat `app/xray/node.py` calls as unreliable network I/O; always handle connection timeouts and node API errors explicitly without crashing callers.
- **Config Validation**: Validate inbound/outbound mutations against `xray_config.json` structure before applying runtime state changes.
- **Single-Worker Constraint**: Marzeta runs Uvicorn with `workers=1` because APScheduler and Xray state live in-process. Use `threading.Lock` when mutating shared in-memory or file-backed state.

---

## 4. Concurrency, Storage & Security Guardrails

1. **Avoid Per-Request Full-File JSON Bottlenecks**: If storing high-frequency telemetry (e.g., HWIDs, device state), prefer SQLite/SQLAlchemy models (via Alembic) or cached in-memory state protected by `threading.Lock` with atomic writes, rather than re-reading and rewriting large JSON files on every HTTP request.
2. **Propagate Write Failures**: Never log-and-ignore disk/DB write failures (`save_*` helpers must raise or return explicit failure status so callers do not report false success).
3. **External HTTP Calls**: Always set explicit `timeout` values on outbound `urllib` / `requests` calls and handle non-2xx responses cleanly.
4. **No Hardcoded Secrets in Repo**: Never commit live API keys, provider secrets, or admin tokens in `manifest.json` `default_config` or Python constants; keep defaults empty (`""`) and configure via `config.json` / env.
5. **Modularize**: Split `api/router.py`, `api/crypto.py`, `api/storage.py`, and `jobs.py` cleanly—never build 1,000+ line monolithic router files.
