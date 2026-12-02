---
name: marzeta-plugin-level1-module
description: >
  Deep-dive guide for building Level 1 (Module) Marzeta plugins. Covers FastAPI routers,
  setup() hooks, Admin/Sudo auth, config.json and settings form schemas, static UI
  mounting, asset uploads, dependencies, and anti-slop modularization.
---

# Marzeta Plugin Level 1 — Module (API, Config & UI)

Use this sub-skill when building a **Level 1 (`"type": "module"`, `"level": 1`)** plugin.
Level 1 inherits all Level 0 capabilities and adds backend FastAPI routes, persistent `config.json`, declarative dashboard settings forms, custom UI views, and static asset management.

---

## 1. Capability Scope

- **Inherited**: `theme.css`, `sub_themes`, `icon`, `README.md`.
- **Added at Level 1**:
  - `api`: FastAPI `APIRouter` mounted at `/api/plugins/<plugin_id>/*`.
  - `config` & `settings`: `config.json` + `default_config` + declarative `settings` form rendered in Marzeta UI.
  - `ui` & `admin_tabs`: Static HTML/JS app in `ui/` mounted at `/api/plugins/<plugin_id>/ui` and navigation entries.
  - `assets`: File uploads (`POST /api/plugins/<id>/upload`, max 15 MB) and public serving (`GET /api/plugins/<id>/assets/<filename>`).
- **Prohibited at Level 1**: `jobs.py` / `tasks.py` (requires Level 2 `core`).

---

## 2. Manifest Schema (`settings` & `ui`)

```json
{
  "id": "my_module",
  "name": "My Module",
  "version": "1.0.0",
  "level": 1,
  "type": "module",
  "description": "Module with settings form, custom API, and dashboard page.",
  "author": "Author",
  "enabled": true,
  "icon": "icon.png",
  "dependencies": [],
  "settings_category": "subscriptions",
  "default_config": {
    "enabled_feature": true,
    "accent_color": "#22c55e",
    "mode": "standard",
    "brand_logo": ""
  },
  "settings": [
    {
      "key": "enabled_feature",
      "label": "Enable Feature",
      "type": "boolean",
      "description": "Toggle feature behavior",
      "default": true
    },
    {
      "key": "accent_color",
      "label": "Accent Color",
      "type": "color",
      "description": "Hex color token",
      "default": "#22c55e"
    },
    {
      "key": "mode",
      "label": "Mode",
      "type": "select",
      "options": ["standard", "compact"],
      "description": "Layout mode",
      "default": "standard"
    },
    {
      "key": "brand_logo",
      "label": "Brand Logo",
      "type": "image",
      "description": "Upload image or provide URL",
      "default": ""
    }
  ],
  "ui": {
    "title": "My Module",
    "icon": "cube",
    "target": "page",
    "location": "menu"
  }
}
```

### Supported `settings` Field Types
- `"string"`, `"number"`, `"boolean"`, `"select"` (with `"options": [...]`), `"color"`, `"image"` (renders uploader backed by `/api/plugins/<id>/upload`).
- `settings_category` (aliases: `category`, `settings_group`): `"subscriptions"`, `"nodes"`, `"notifications"`, `"anticensorship"`, `"system"`, or a custom category slug.
- `ui` options: `target` (`"page"` or `"popup"`), `location` (`"menu"`, `"header"`, `"both"`). `admin_tabs` can also be declared at top level or inside `ui`.

---

## 3. FastAPI Router (`api/router.py`)

`PluginManager._find_api_file()` checks in order: `api/router.py`, `api.py`, `api/__init__.py`.
Export `router = APIRouter()` (or `get_router()`).

```python
import json
import logging
from pathlib import Path
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.db import Session, get_db
from app.models.admin import Admin

logger = logging.getLogger("uvicorn.error")
router = APIRouter()

PLUGIN_DIR = Path(__file__).parent.parent
CONFIG_FILE = PLUGIN_DIR / "config.json"


def load_config() -> Dict[str, Any]:
    if not CONFIG_FILE.is_file():
        return {}
    try:
        with open(CONFIG_FILE, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        logger.warning(f"[my_module] Failed to read config.json: {e}")
        return {}


class ActionPayload(BaseModel):
    value: str


@router.get("/status")
def get_status(admin: Admin = Depends(Admin.get_current)):
    return {"status": "ok", "admin": admin.username}


@router.post("/action")
def run_action(
    payload: ActionPayload,
    db: Session = Depends(get_db),
    admin: Admin = Depends(Admin.check_sudo_admin),
):
    return {"ok": True, "value": payload.value}


def setup(app, plugin):
    """Optional hook called once when plugin API is loaded."""
    logger.info(f"[{plugin.id}] Initialized")
```

### Routing & Security Rules
- **Automatic Guard**: Every route under `/api/plugins/<plugin_id>/*` is wrapped with `Depends(ensure_plugin_enabled(plugin.id))`, returning `403` when disabled.
- **Admin Auth**: Always protect mutating or sensitive endpoints with `Depends(Admin.get_current)` or `Depends(Admin.check_sudo_admin)` (or check `admin.is_sudo`).
- **Config Endpoints**: Built-in `GET /api/plugins/{id}/config` and `PUT /api/plugins/{id}/config` already read/write `config.json` (Sudo required). Do not duplicate them unless custom validation is needed.
- **Static UI**: If `ui/` exists, `StaticFiles(directory=str(ui_dir), html=True)` is mounted automatically at `/api/plugins/<plugin_id>/ui`.

---

## 4. Anti-Slop & Modularity Rules for Level 1

1. **No Dead Constants**: Do not define `CONFIG_FILE` or `MANIFEST_FILE` if `load_config()` delegates elsewhere.
2. **No Silent Catches**: Never write `except Exception: pass` when reading/writing `config.json` or calling dependent plugins; log with `logger.warning` / `logger.error` or raise `HTTPException`.
3. **Split Large Routers**: If `api/router.py` exceeds ~300 lines, split domain logic into `api/service.py`, `api/schemas.py`, or `api/storage.py` and keep `router.py` thin.
4. **Declare Dependencies**: If importing from another plugin (e.g. `happ`), list it in `"dependencies": ["happ"]` so load order and enable/disable checks are enforced.
