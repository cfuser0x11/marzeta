import json
import mimetypes
from pathlib import Path
import re
from typing import Any, Dict, List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from app.models.admin import Admin
from app.plugins.manager import ensure_plugin_enabled, plugin_manager
from app.utils import responses
from config import PLUGINS_ENABLED

router = APIRouter(tags=["Plugins"], prefix="/api", responses={401: responses._401})


class PluginResponse(BaseModel):
    id: str
    name: str
    version: str
    type: str = "module"
    level: int = 1
    capabilities: List[str] = []
    description: str
    author: str
    enabled: bool
    has_api: bool
    api_url: str
    ui: Dict[str, Any] | None = None
    ui_url: str = ""
    icon: str | None = None
    icon_url: str = ""
    docs: str | None = None
    has_docs: bool = False
    error: str | None = None
    admin_tabs: List[Any] | None = None
    has_config: bool = False
    settings: Any | None = None
    settings_category: Any | None = None
    has_theme: bool = False
    theme_url: str = ""
    has_jobs: bool = False
    sub_themes: List[Dict[str, Any]] | None = None
    dependencies: List[str] = []


class TogglePluginRequest(BaseModel):
    enabled: bool


@router.get("/plugins", response_model=List[PluginResponse])
def get_plugins(admin: Admin = Depends(Admin.get_current)):
    """List all installed plugins and their status."""
    plugin_manager.discover_plugins()
    return [PluginResponse(**p.to_dict()) for p in plugin_manager.plugins.values()]


@router.get("/plugins/{plugin_id}/icon")
def get_plugin_icon(plugin_id: str):
    """Retrieve the plugin's icon file (supports png, svg, jpg, webp with max 512 resolution)."""
    plugin = plugin_manager.get_plugin_or_404(plugin_id)
    plugin_dir = Path(plugin.path)

    # Re-discover if icon file was updated on disk
    if not plugin.icon or not (plugin_dir / plugin.icon).is_file():
        plugin_manager.discover_plugins()
        plugin = plugin_manager.get_plugin_or_404(plugin_id)
        plugin_dir = Path(plugin.path)

    if plugin.icon and not plugin.icon.startswith(("http://", "https://", "data:")):
        icon_path = (plugin_dir / plugin.icon).resolve()
        if icon_path.is_file() and icon_path.is_relative_to(plugin_dir.resolve()):
            ext = icon_path.suffix.lower()
            media_type = "image/png"
            if ext == ".svg":
                media_type = "image/svg+xml"
            elif ext in [".jpg", ".jpeg"]:
                media_type = "image/jpeg"
            elif ext == ".webp":
                media_type = "image/webp"
            return FileResponse(str(icon_path), media_type=media_type)

    raise HTTPException(status_code=404, detail="No icon file found for plugin")


@router.get("/plugins/{plugin_id}/theme.css")
def get_plugin_theme_css(plugin_id: str):
    """Retrieve the plugin's theme CSS file."""
    plugin = plugin_manager.get_plugin_or_404(plugin_id)
    plugin_dir = Path(plugin.path)
    candidates = [plugin.theme_css] if plugin.theme_css else ["theme.css", "style.css", "styles.css"]
    for candidate in candidates:
        if candidate:
            css_path = (plugin_dir / candidate).resolve()
            if css_path.is_file() and css_path.is_relative_to(plugin_dir.resolve()):
                return FileResponse(str(css_path), media_type="text/css")

    raise HTTPException(status_code=404, detail="No theme CSS found for plugin")


@router.get("/plugins/{plugin_id}", response_model=PluginResponse)
def get_plugin(plugin_id: str, admin: Admin = Depends(Admin.get_current)):
    """Get details of a single plugin."""
    plugin = plugin_manager.get_plugin_or_404(plugin_id)
    return PluginResponse(**plugin.to_dict())


@router.post("/plugins/{plugin_id}/toggle", response_model=PluginResponse)
def toggle_plugin(
    plugin_id: str,
    payload: TogglePluginRequest,
    admin: Admin = Depends(Admin.get_current),
):
    """Enable or disable a plugin (Sudo required)."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to toggle plugins")

    plugin = plugin_manager.toggle_plugin(plugin_id, payload.enabled)
    return PluginResponse(**plugin.to_dict())


@router.post("/plugins/reload", response_model=List[PluginResponse])
def reload_plugins(admin: Admin = Depends(Admin.get_current)):
    """Reload all plugins from disk (Sudo required)."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to reload plugins")

    plugin_manager.reload()
    return [PluginResponse(**p.to_dict()) for p in plugin_manager.plugins.values()]


@router.post("/plugins/import", response_model=PluginResponse)
async def import_plugin(
    file: UploadFile = File(...),
    admin: Admin = Depends(Admin.get_current),
):
    """Import a plugin from an uploaded .zip archive (Sudo required)."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to import plugins")

    if not file.filename or not file.filename.endswith(".zip"):
        raise HTTPException(status_code=400, detail="Only .zip files are supported")

    content = await file.read()
    if len(content) > 50 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Plugin zip archive exceeds 50MB limit")

    try:
        plugin = plugin_manager.import_plugin(content)
        return PluginResponse(**plugin.to_dict())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to import plugin: {e}")


@router.delete("/plugins/{plugin_id}")
def delete_plugin(
    plugin_id: str,
    admin: Admin = Depends(Admin.get_current),
):
    """Uninstall a plugin (Sudo required)."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to uninstall plugins")
    try:
        plugin_manager.uninstall_plugin(plugin_id)
        return {"status": "ok", "message": f"Plugin {plugin_id} uninstalled"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to uninstall plugin: {e}")


@router.get("/plugins/{plugin_id}/config")
def get_plugin_config(plugin_id: str, admin: Admin = Depends(Admin.get_current)) -> Dict[str, Any]:
    """Retrieve the configuration for a plugin (Sudo required)."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to view plugin config")

    plugin = plugin_manager.get_plugin_or_404(plugin_id)
    config_file = Path(plugin.path) / "config.json"
    if config_file.is_file():
        try:
            with open(config_file, "r", encoding="utf-8") as f:
                return json.load(f)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to read config: {e}")

    # Return default config from manifest or empty dict
    return plugin.manifest.get("default_config", {})


@router.put("/plugins/{plugin_id}/config")
def update_plugin_config(
    plugin_id: str,
    payload: Dict[str, Any],
    admin: Admin = Depends(Admin.get_current),
) -> Dict[str, Any]:
    """Update configuration for a plugin (Sudo required)."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to update plugin config")

    plugin = plugin_manager.get_plugin_or_404(plugin_id)
    config_file = Path(plugin.path) / "config.json"
    try:
        with open(config_file, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2, ensure_ascii=False)
        plugin.has_config = True
        return payload
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to write config: {e}")


ALLOWED_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".svg", ".webp", ".gif", ".ico",
    ".bmp", ".avif", ".mp4", ".webm", ".woff", ".woff2", ".ttf", ".json"
}


@router.post("/plugins/{plugin_id}/upload")
async def upload_plugin_asset(
    plugin_id: str,
    file: UploadFile = File(...),
    admin: Admin = Depends(Admin.get_current),
) -> Dict[str, Any]:
    """Upload a static asset (image, icon, font) for a plugin (Sudo required)."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to upload plugin assets")

    plugin = plugin_manager.get_plugin_or_404(plugin_id)
    raw_name = Path(file.filename or "upload").name
    ext = Path(raw_name).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=f"File extension '{ext}' is not permitted")

    # Sanitize base filename
    base_name = re.sub(r"[^a-zA-Z0-9_\-\.]", "_", Path(raw_name).stem).strip("._") or "asset"
    safe_filename = f"{base_name}{ext}"

    assets_dir = Path(plugin.path) / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)

    target_file = assets_dir / safe_filename
    content = await file.read()
    if len(content) > 15 * 1024 * 1024:  # 15 MB limit
        raise HTTPException(status_code=400, detail="File size exceeds 15 MB limit")

    with open(target_file, "wb") as f:
        f.write(content)

    url = f"/api/plugins/{plugin_id}/assets/{safe_filename}"
    return {
        "url": url,
        "filename": safe_filename,
        "size": len(content),
    }


@router.get("/plugins/{plugin_id}/assets/{filename}")
def get_plugin_asset(plugin_id: str, filename: str):
    """Retrieve an uploaded static asset for a plugin (Public access for subscription pages & clients)."""
    plugin = plugin_manager.get_plugin_or_404(plugin_id)
    assets_dir = Path(plugin.path) / "assets"

    # Path traversal protection
    clean_name = Path(filename).name
    if clean_name != filename or ".." in filename:
        raise HTTPException(status_code=400, detail="Invalid asset filename")

    target_file = (assets_dir / clean_name).resolve()
    if not target_file.is_file() or not target_file.is_relative_to(assets_dir.resolve()):
        raise HTTPException(status_code=404, detail="Asset not found")

    ext = target_file.suffix.lower()
    media_type, _ = mimetypes.guess_type(str(target_file))
    if ext == ".svg":
        media_type = "image/svg+xml"
    elif ext == ".webp":
        media_type = "image/webp"

    return FileResponse(
        str(target_file),
        media_type=media_type or "application/octet-stream",
        headers={"Cache-Control": "public, max-age=86400"},
    )


def register_plugin_routes():
    """Register API routes from all discovered plugins under /api/plugins/{plugin_id}."""
    if not PLUGINS_ENABLED:
        return
    plugin_manager.discover_plugins()
    for plugin in plugin_manager.plugins.values():
        if plugin.has_api:
            plugin_manager.load_plugin_api(plugin, force=True)
            if plugin.router:
                # Include plugin's router under /api/plugins/{plugin_id} with enabled check
                router.include_router(
                    plugin.router,
                    prefix=f"/plugins/{plugin.id}",
                    tags=[f"Plugin: {plugin.name}"],
                    dependencies=[Depends(ensure_plugin_enabled(plugin.id))],
                )


# Auto-register on module load
register_plugin_routes()
