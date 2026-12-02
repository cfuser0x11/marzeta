# Marzeta Plugin Development Guide

Marzeta implements a modular **Plugin Engine**. Each plugin is an autonomous package with its own **FastAPI backend API** and parametric configuration, fully integrated into the Marzeta dashboard under the **Plugins** section.

Plugin settings are edited directly in the native Marzeta UI (Chakra UI design system), and parameters are persisted to the plugin's `config.json`.

---

## Directory Structure

All plugins reside in `./plugins/` at the project root (configurable via `PLUGINS_PATH` in `config.py` or `.env`).

Each plugin lives in its own subdirectory:

```text
plugins/
└── <plugin_id>/
    ├── manifest.json       # Required: plugin metadata and schema
    ├── config.json         # Optional: persisted parameter values (edited via dashboard)
    └── api/                # Optional: plugin backend (FastAPI Router)
        ├── __init__.py     # Exports router
        └── router.py       # API routes and business logic
```

---

## Capability Levels Architecture

Marzeta enforces a three-tier capability model (**Level 0 -> Level 1 -> Level 2**). Each level inherits 100% of the previous level's capabilities and raises the permission ceiling.

All features within a level are **100% optional**: a plugin only includes the components it needs.

```text
▲  LEVEL 2: CORE    (Marzeta core, Xray-core, background jobs.py, header actions)
│      ▲
│      │  inherits Module + Theme capabilities
│      │
├── LEVEL 1: MODULE  (FastAPI Router, config.json, settings forms, custom UI)
│      ▲
│      │  inherits Theme capabilities
│      │
└── LEVEL 0: THEME   (CSS palette, Chakra UI variables, dual Light/Dark variants)
```

### Access Levels

| Level | `type` | Purpose | Available Capabilities (all optional) |
|---|---|---|---|
| **Level 0** | `theme` | Visual themes | `theme_css`, color palettes, theme switching. No backend code execution. |
| **Level 1** | `module` | Application modules | Inherits `theme` + `api/router.py`, `config.json`, `settings`, custom `ui`. |
| **Level 2** | `core` | System modules | Inherits `module` + `jobs.py` (APScheduler), Xray-core gRPC, header buttons (`ui.location: "header"`), `setup()` hooks. |

---

## 1. Plugin Manifest (`manifest.json`)

`manifest.json` defines the plugin's metadata:

```json
{
  "id": "my_custom_plugin",
  "name": "Custom Plugin Name",
  "version": "1.0.0",
  "level": 1,
  "type": "module",
  "description": "Short description of what your plugin does",
  "author": "Your Name / Team",
  "enabled": true
}
```

### Manifest Fields
| Field | Type | Description |
|---|---|---|
| `id` | string | Unique plugin identifier (lowercase letters, digits, hyphens, underscores). Used in route URLs. |
| `name` | string | Human-readable plugin name displayed in the dashboard. |
| `version` | string | Plugin version (SemVer, e.g. `1.0.0`). |
| `level` | integer | Access level: `0` (Theme), `1` (Module), `2` (Core). |
| `type` | string | Alias for level: `"theme"`, `"module"`, or `"core"`. |
| `description` | string | Description of plugin functionality. |
| `author` | string | Author or maintainer. |
| `enabled` | boolean | Initial enabled state by default. |

---

## 2. Configuration & Parameters (`config.json`)

`config.json` stores parameters managed by the admin in the Marzeta dashboard:

```json
{
  "refresh_interval_seconds": 10,
  "alert_threshold": 85,
  "telegram_notify": true,
  "endpoint_host": "1.1.1.1"
}
```

### How It Works in the UI
1. The Marzeta dashboard reads keys and value types (`boolean`, `number`, `string`) automatically.
2. Generates corresponding controls (Chakra UI `Switch`, `Input type="number"`, `Input type="text"`).
3. Provides a **Raw JSON Editor** tab for arbitrary editing and adding new keys.
4. Clicking **Save Settings** writes the configuration to `config.json` on disk, immediately available to the plugin backend.

---

## 3. Backend API (`plugin/api`)

Plugin backends are written in Python using **FastAPI**.

### Example `plugins/<plugin_id>/api/router.py`:
```python
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from app.models.admin import Admin

router = APIRouter()

class EchoRequest(BaseModel):
    text: str

@router.get("/status")
def get_status(admin: Admin = Depends(Admin.get_current)):
    """Endpoint accessible only to authenticated admins."""
    return {
        "status": "ok",
        "admin_user": admin.username,
        "is_sudo": admin.is_sudo,
    }

@router.post("/echo")
def post_echo(payload: EchoRequest):
    """Example POST endpoint with Pydantic validation."""
    return {"reply": f"Received: {payload.text}"}
```

In `plugins/<plugin_id>/api/__init__.py`:
```python
from .router import router

__all__ = ["router"]
```

### Endpoint Routing
All plugin endpoints are automatically mounted under:
```text
/api/plugins/<plugin_id>/<route_path>
```
For example:
- `GET /api/plugins/my_custom_plugin/status`
- `POST /api/plugins/my_custom_plugin/echo`

### Accessing Marzeta Internals
Inside a plugin you can import core platform modules:
- **Database**: `from app.db import get_db, Session, crud`
- **Admin & User models**: `from app.models.admin import Admin`, `from app.models.user import User`
- **Xray Core**: `from app import xray`
- **Configuration**: `from config import DEBUG, XRAY_JSON, ...`

---

## 4. System Plugin Management Endpoints

| Method | URL | Description | Access |
|---|---|---|---|
| `GET` | `/api/plugins` | List all discovered plugins and their status | Any admin |
| `GET` | `/api/plugins/{plugin_id}` | Get details for a specific plugin | Any admin |
| `POST` | `/api/plugins/{plugin_id}/toggle` | Enable (`{"enabled": true}`) or disable (`{"enabled": false}`) a plugin | Sudo only |
| `GET` | `/api/plugins/{plugin_id}/config` | Retrieve plugin `config.json` | Sudo only |
| `PUT` | `/api/plugins/{plugin_id}/config` | Update and save plugin `config.json` | Sudo only |
| `POST` | `/api/plugins/reload` | Hot-reload all plugins from disk without server restart | Sudo only |

---

## 5. Plugins Page in Marzeta Dashboard (`#/plugins`)

The Plugins page spans the full workspace width:

- **Left column**:
  - Quick search by name, ID, description, and author.
  - List of installed plugins with status badges (`Active` / `Disabled`), versions, and `API` badge.
- **Right column**:
  - Selected plugin card: name, status, version, author, active toggle.
  - **Interactive Settings Form**: inputs and switches styled with the Marzeta design system.
  - **Raw JSON Editor**: tab for direct JSON editing.
  - **Save Settings** button to persist parameters.
  - **API Integration** block with **Test API Call** for instant route verification.

---

## Hot Reload

After adding or modifying plugin files:
1. Open the **Plugins** section in the Marzeta dashboard.
2. Click **Reload Plugins** in the top-right corner.
3. New routes and configurations are loaded immediately without restarting the server.
