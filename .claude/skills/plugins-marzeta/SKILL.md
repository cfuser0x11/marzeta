---
name: plugins-marzeta
description: >
  Guide and reference for developing, structuring, configuring, and packaging plugins
  for the Marzeta platform. Covers Level 0 (Theme), Level 1 (Module), and Level 2 (Core)
  capabilities, manifest.json schemas, FastAPI API routers, background jobs, settings injection,
  and dashboard UI integration.
---

# Marzeta Plugin Development Guide

This skill provides the complete architecture, directory structure, manifest schema, backend APIs, and lifecycle conventions for building plugins for **Marzeta**.

---

## 1. Core Architectural Concepts

The Marzeta Plugin Engine is built on a **layered, capability-based inheritance model**:

```text
▲  Level 2: CORE    (Inherits Module + Theme; background jobs, Xray gRPC, root access)
│      ▲
│      │
├── Level 1: MODULE  (Inherits Theme; FastAPI router, config.json, settings forms, custom UI)
│      ▲
│      │
└── Level 0: THEME   (Visual styling: Chakra UI CSS variables, sub_themes HTML/CSS)
```

### Key Principles:
1. **Inheritance**: Each level inherits 100% of the capabilities of lower levels.
2. **100% Optional Features**: The level sets the **ceiling of permissions**, not required files. A Level 2 plugin can be a single `jobs.py` without UI or API. A Level 1 plugin can be API-only or settings-only.
3. **Automatic Detection**: Marzeta discovers features based on file presence:
   - `theme.css` present ➔ `theme` capability active.
   - `sub_themes` declared ➔ subscription templates active.
   - `api/router.py` present (Level >= 1) ➔ `api` mounted.
   - `config.json` or `settings` present (Level >= 1) ➔ `config` / `settings` form active.
   - `jobs.py` present (Level >= 2) ➔ APScheduler jobs registered.

---

## 2. Directory Structure

All plugins reside in `./plugins/<plugin_id>/`:

```text
plugins/<plugin_id>/
├── manifest.json       # Required: metadata, level, capabilities, settings
├── icon.png            # Recommended: 512x512 PNG app icon (or icon.svg)
├── README.md           # Documentation shown in Plugins Overview tab
├── config.json         # Optional: default parameter values saved by dashboard
├── theme.css           # Optional (Level 0+): Chakra UI CSS theme tokens
├── jobs.py             # Optional (Level 2 Core): APScheduler background tasks
├── ui/                 # Optional: static HTML/JS webview (mounted at /api/plugins/<id>/ui)
└── api/                # Optional (Level 1+): FastAPI router
    ├── __init__.py     # from .router import router; __all__ = ["router"]
    └── router.py       # APIRouter definitions
```

---

## 3. Manifest Specification (`manifest.json`)

```json
{
  "id": "my_plugin",
  "name": "My Plugin",
  "version": "1.0.0",
  "level": 1,
  "type": "module",
  "description": "Short explanation of what the plugin does",
  "author": "Author or Team",
  "enabled": true,
  "icon": "icon.png",
  "theme_css": "theme.css",
  "sub_themes": [
    { "id": "my_sub_theme", "name": "My Custom Landing Page" }
  ],
  "settings_category": "subscriptions",
  "default_config": {
    "api_token": "",
    "refresh_seconds": 30,
    "notify_admins": true
  },
  "settings": [
    {
      "key": "api_token",
      "label": "API Token",
      "type": "string",
      "description": "Authentication token for external service",
      "default": ""
    },
    {
      "key": "refresh_seconds",
      "label": "Refresh Interval",
      "type": "number",
      "description": "Polling frequency in seconds",
      "default": 30
    },
    {
      "key": "notify_admins",
      "label": "Notify Admins",
      "type": "boolean",
      "description": "Send alerts on critical events",
      "default": true
    },
    {
      "key": "mode",
      "label": "Operation Mode",
      "type": "select",
      "options": ["fast", "balanced", "secure"],
      "description": "Operating profile",
      "default": "balanced"
    }
  ],
  "ui": {
    "title": "My Plugin",
    "icon": "cube",
    "target": "page",
    "location": "menu"
  }
}
```

### Manifest Fields:

| Field | Type | Level | Description |
|---|---|---|---|
| `id` | `string` | All | Unique slug (`[a-z0-9_-]`). Used in URLs and storage keys. |
| `name` | `string` | All | Display name shown in UI. |
| `version` | `string` | All | SemVer string, e.g. `1.0.0`. |
| `level` | `integer` | All | Access ceiling: `0` (Theme), `1` (Module), `2` (Core). |
| `type` | `string` | All | Alias for level: `"theme"`, `"module"`, `"core"`. |
| `icon` | `string` | All | Relative filename of icon (e.g. `icon.png`). |
| `theme_css` | `string` | 0+ | Relative CSS file for Marzeta dashboard theme. |
| `sub_themes` | `array` | 0+ | List of `{ "id": "...", "name": "..." }` subscription page themes. |
| `settings_category` | `string` | 1+ | Target section in Marzeta settings: `"subscriptions"`, `"nodes"`, `"notifications"`, `"anticensorship"`, `"system"`, or custom. |
| `default_config` | `object` | 1+ | Initial key-value dictionary for `config.json`. |
| `settings` | `array` | 1+ | Form field descriptors (renders native Chakra UI controls). |
| `ui` | `object` | 1+ | Navigation entry: `title`, `icon`, `target` (`page` or `popup`), `location` (`menu`, `header`, `both`). |

---

## 4. Backend API Development (`api/router.py`)

A Level 1+ plugin can define custom FastAPI routes.

### Basic Structure:
```python
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.db import Session, get_db, crud
from app.models.admin import Admin
from app.models.user import UserResponse

router = APIRouter()

class ActionRequest(BaseModel):
    target: str
    amount: int = 1

@router.get("/status")
def get_status(admin: Admin = Depends(Admin.get_current)):
    """Available to any authenticated admin."""
    return {"status": "ok", "admin": admin.username}

@router.post("/action")
def run_action(
    payload: ActionRequest,
    db: Session = Depends(get_db),
    admin: Admin = Depends(Admin.check_sudo_admin),
):
    """Restricted to sudo admins only."""
    return {"executed": True, "target": payload.target}
```

### URL Prefix & Security:
- All plugin endpoints are automatically prefixed with:
  ```
  /api/plugins/<plugin_id>/<route_path>
  ```
- Endpoints are automatically guarded by `ensure_plugin_enabled(plugin_id)`. If an admin disables the plugin in the dashboard, calls to `/api/plugins/<id>/*` immediately return `403 Forbidden`.

### Optional Lifecycle Hook:
In `api/router.py` (or `api/__init__.py`), export an optional `setup(app, plugin)` function to configure middleware or event listeners:
```python
def setup(app, plugin):
    # Executed once during plugin initialization
    pass
```

---

## 5. Background Jobs (`jobs.py` — Level 2 Core only)

Level 2 plugins can schedule recurrent background tasks using Marzeta's `APScheduler`:

```python
import logging
from app.db import GetDB, crud
from app.utils.concurrency import safe_execute

logger = logging.getLogger("uvicorn.error")

def run_periodic_task(plugin):
    with GetDB() as db:
        # Perform maintenance, sync, or telemetry
        pass

def setup_jobs(scheduler, plugin):
    scheduler.add_job(
        safe_execute,
        'interval',
        minutes=15,
        args=[run_periodic_task, plugin],
        id=f"plugin_{plugin.id}_task",
        replace_existing=True,
    )
    logger.info(f"[Plugin {plugin.id}] Registered 15-minute background job")
```

When the plugin is toggled to `disabled`, Marzeta automatically removes all jobs prefixed with `plugin_<plugin_id>`.

---

## 6. Theme Development (Level 0)

### 1. Dashboard Theme (`theme.css`):
Override Chakra UI CSS variables for light and dark modes:

```css
[data-theme="light"], .chakra-ui-light {
  --chakra-colors-chakra-body-bg: #f8fafc !important;
  --chakra-colors-primary-500: #2563eb !important;
}

[data-theme="dark"], .chakra-ui-dark {
  --chakra-colors-chakra-body-bg: #0f172a !important;
  --chakra-colors-primary-500: #38bdf8 !important;
}
```

### 2. Subscription Page Theme:
Place Jinja2 templates in `app/templates/subscription/<theme_id>.html` and declare them in `sub_themes`:

```json
"sub_themes": [
  { "id": "my_style", "name": "My Style" }
]
```

When active, Marzeta serves this template when clients visit `/sub/{token}` in web browsers. If the plugin is disabled, Marzeta automatically rolls back to the `classic` template.

---

## 7. Packaging & Distribution

To package a plugin for distribution:
```bash
cd plugins/my_plugin
zip -r ../my_plugin.zip . -x "**/__pycache__/*" "*.pyc" ".DS_Store"
```

Admins can upload `my_plugin.zip` directly via the **Import Plugin** button in the dashboard or via `POST /api/plugins/import`.

---

## 8. Hot Reloading

After editing files on disk, trigger hot reload without restarting Marzban:
- In Dashboard: Click the **Reload** button in the Plugins header.
- Via CLI: `POST /api/plugins/reload` (requires Sudo token).
