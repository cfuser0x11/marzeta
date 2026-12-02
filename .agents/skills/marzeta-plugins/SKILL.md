---
name: marzeta-plugins
description: >
  Core router skill for designing, classifying, and building Marzeta plugins.
  Determines the required plugin access level (Level 0 Theme, Level 1 Module, or Level 2 Core)
  from user requirements and routes to the corresponding deep-dive sub-skill.
---

# Marzeta Plugins — Core Architecture & Level Router

Use this skill first whenever a task involves creating, auditing, or extending a plugin in `plugins/<plugin_id>/`.
This skill classifies the plugin into one of three capability levels and routes you to the exact deep-dive sub-skill for implementation.

---

## 1. Access-Level Classification (Decision Matrix)

Marzeta uses a **layered capability ceiling** enforced by `app/plugins/manager.py`:

| Level | `type` | Allowed Capabilities | Typical Use Cases | Deep-Dive Sub-Skill |
|---|---|---|---|---|
| **0** | `"theme"` | `theme` (`theme.css`, `sub_themes`, `icon`, `README.md`) | Dashboard color/token skins, subscription landing page themes without backend logic | `marzeta-plugin-level0-theme` |
| **1** | `"module"` | Level 0 + `api`, `config`, `settings`, `ui`, `admin_tabs`, `assets` | Custom FastAPI endpoints, settings forms in Marzeta UI, static webview/iframe pages, user/admin tools | `marzeta-plugin-level1-module` |
| **2** | `"core"` | Level 0 + Level 1 + `jobs` (`jobs.py`/`tasks.py`), Xray-core & scheduler access | Periodic background sync, HWID/device enforcement, Xray-core gRPC/config hooks, subscription encryption | `marzeta-plugin-level2-core` |

### Quick Classification Rules
1. **Pick the lowest level that satisfies the requirements** (principle of least privilege):
   - Only CSS variables or subscription HTML/CSS? ➔ **Level 0 (`theme`)**.
   - Needs HTTP endpoints, `config.json`, settings UI, or custom dashboard page? ➔ **Level 1 (`module`)**.
   - Needs APScheduler background jobs (`jobs.py`), Xray-core operations, or system-level hooks? ➔ **Level 2 (`core`)**.
2. **Inheritance**: Higher levels inherit 100% of lower-level capabilities.
3. **Optional Files**: Level defines the *permission ceiling*, not mandatory files. A Level 2 plugin can be just `manifest.json` + `jobs.py`. A Level 1 plugin can be settings-only without `api/`.
4. **Hard Enforcement**: `PluginManager` actively blocks out-of-level features:
   - Level 0 with `api/router.py` ➔ backend API is **skipped** with a warning.
   - Level 0 or 1 with `jobs.py` ➔ background jobs are **skipped** with a warning.

---

## 2. Minimal Plugin Skeleton

Every plugin lives in `plugins/<plugin_id>/` (directories starting with `.` or `_` are ignored):

```text
plugins/<plugin_id>/
├── manifest.json       # Metadata, level/type, dependencies, optional settings & ui
├── icon.png            # Optional: png/svg/jpg/webp (max 512px) -> /api/plugins/<id>/icon
├── README.md           # Optional: rendered in Plugins Overview tab
├── theme.css           # Level 0+: dashboard CSS overrides -> /api/plugins/<id>/theme.css
├── config.json         # Level 1+: persisted runtime config
├── assets/             # Level 1+: uploaded/static assets -> /api/plugins/<id>/assets/<file>
├── ui/                 # Level 1+: static HTML/JS app -> /api/plugins/<id>/ui
├── api/                # Level 1+: FastAPI router -> /api/plugins/<id>/*
│   ├── __init__.py
│   └── router.py
└── jobs.py             # Level 2: APScheduler tasks (setup_jobs)
```

---

## 3. Shared Manifest Core Fields

```json
{
  "id": "my_plugin",
  "name": "My Plugin",
  "version": "1.0.0",
  "level": 1,
  "type": "module",
  "description": "Concise summary of plugin functionality",
  "author": "Author",
  "enabled": true,
  "icon": "icon.png",
  "dependencies": []
}
```

- `id`: lowercase slug (`[a-z0-9_-]`), matches folder name.
- `dependencies` (aliases: `depends_on`, `deps`): list of plugin IDs. `PluginManager.get_load_order()` topologically sorts plugins (and sorts by `level` descending: Core -> Module -> Theme). Enabling a plugin fails (`400`) if dependencies are missing/disabled; disabling a dependency fails (`400`) while dependents remain enabled.

---

## 4. Packaging, Hot Reload & Anti-Slop Standards

- **Hot Reload**: `POST /api/plugins/reload` (Sudo) or **Reload** button in Dashboard.
- **Import / Export**: Zip contents of `plugins/<plugin_id>/` (exclude `__pycache__`, `*.pyc`, `.DS_Store`, max 50 MB) and upload via `POST /api/plugins/import`.
- **Anti-Slop Guardrails**:
  - Never leave `.bak`, `test_*.html`, or scratch files inside a plugin directory.
  - Never swallow errors with bare `except: pass` or silent `except Exception: pass`; log actionable context via `logging.getLogger("uvicorn.error")`.
  - Keep `router.py` focused on HTTP routing; extract storage, crypto, or external API clients into sibling modules under `api/` when logic grows.

---

## 5. Next Step: Load the Level Sub-Skill

After determining the level above, **read the corresponding sub-skill before writing code**:
- **Level 0 (Theme)**: `.agents/skills/marzeta-plugin-level0-theme/SKILL.md`
- **Level 1 (Module)**: `.agents/skills/marzeta-plugin-level1-module/SKILL.md`
- **Level 2 (Core)**: `.agents/skills/marzeta-plugin-level2-core/SKILL.md`
