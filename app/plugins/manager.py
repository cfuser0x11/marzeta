import importlib.util
import io
import json
import logging
import re
import shutil
import sys
import zipfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, FastAPI, HTTPException

from config import PLUGINS_ENABLED, PLUGINS_PATH

logger = logging.getLogger("uvicorn.error")


LEVEL_THEME = 0    # Level 0: Pure design & styling (theme.css, swatches, no backend execution)
LEVEL_MODULE = 1   # Level 1: Application module (FastAPI router, config.json, settings forms, UI pages/popups)
LEVEL_CORE = 2     # Level 2: Core system privileges (APScheduler jobs, Xray-core gRPC access, header injection)

LEVEL_NAMES = {
    LEVEL_THEME: "theme",
    LEVEL_MODULE: "module",
    LEVEL_CORE: "core",
}

LEVEL_MAP = {
    "theme": LEVEL_THEME,
    "style": LEVEL_THEME,
    "module": LEVEL_MODULE,
    "extension": LEVEL_MODULE,
    "app": LEVEL_MODULE,
    "core": LEVEL_CORE,
    "system": LEVEL_CORE,
}


@dataclass
class Plugin:
    id: str
    name: str
    version: str = "1.0.0"
    type: str = "module"
    level: int = 1
    description: str = ""
    author: str = ""
    enabled: bool = True
    path: str = ""
    capabilities: List[str] = field(default_factory=list)
    has_api: bool = False
    api_url: str = ""
    ui: Optional[Dict[str, Any]] = None
    ui_url: str = ""
    error: Optional[str] = None
    icon: Optional[str] = None
    icon_url: str = ""
    docs: str = ""
    admin_tabs: Optional[List[Any]] = None
    has_config: bool = False
    settings: Optional[Any] = None
    theme_css: Optional[str] = None
    has_jobs: bool = False
    sub_themes: Optional[List[Dict[str, Any]]] = None
    dependencies: List[str] = field(default_factory=list)
    manifest: Dict[str, Any] = field(default_factory=dict)
    router: Optional[APIRouter] = None
    module: Optional[Any] = None
    jobs_module: Optional[Any] = None

    def to_dict(self) -> Dict[str, Any]:
        settings = self.settings or self.manifest.get("settings") or self.manifest.get("settings_schema")
        has_theme = bool(self.theme_css)
        sub_themes = self.sub_themes or self.manifest.get("sub_themes") or []
        return {
            "id": self.id,
            "name": self.name,
            "version": self.version,
            "type": self.type,
            "level": self.level,
            "capabilities": self.capabilities,
            "description": self.description,
            "author": self.author,
            "enabled": self.enabled,
            "has_api": self.has_api,
            "api_url": self.api_url,
            "ui": self.ui,
            "ui_url": self.ui_url,
            "icon": self.icon,
            "icon_url": self.icon_url,
            "docs": self.docs,
            "has_docs": bool(self.docs and self.docs.strip()),
            "admin_tabs": self.admin_tabs,
            "has_config": self.has_config,
            "settings": settings,
            "settings_category": self.manifest.get("settings_category") or self.manifest.get("category") or self.manifest.get("settings_group"),
            "has_theme": has_theme,
            "theme_url": f"/api/plugins/{self.id}/theme.css" if has_theme else "",
            "has_jobs": self.has_jobs,
            "sub_themes": sub_themes,
            "dependencies": self.dependencies,
            "error": self.error,
        }


def ensure_plugin_enabled(plugin_id: str):
    def dependency():
        p = plugin_manager.get_plugin_or_404(plugin_id)
        if not p.enabled:
            raise HTTPException(status_code=403, detail=f"Plugin '{plugin_id}' is disabled")
    return dependency


class PluginManager:
    def __init__(self, plugins_path: str = PLUGINS_PATH):
        self.plugins_path = Path(plugins_path).resolve()
        self.state_file = self.plugins_path / ".plugins_state.json"
        self.plugins: Dict[str, Plugin] = {}
        self.state: Dict[str, bool] = {}
        self.app: Optional[FastAPI] = None

    def _ensure_dir(self):
        try:
            self.plugins_path.mkdir(parents=True, exist_ok=True)
        except Exception as e:
            logger.error(f"[Plugins] Failed to create plugins directory {self.plugins_path}: {e}")

    def get_plugin_or_404(self, plugin_id: str) -> Plugin:
        if plugin_id not in self.plugins:
            self.discover_plugins()
        if plugin_id not in self.plugins:
            raise HTTPException(status_code=404, detail=f"Plugin '{plugin_id}' not found")
        return self.plugins[plugin_id]

    def load_state(self):
        if self.state_file.is_file():
            try:
                with open(self.state_file, "r", encoding="utf-8") as f:
                    self.state = json.load(f)
            except Exception as e:
                logger.warning(f"[Plugins] Could not read plugins state file: {e}")
                self.state = {}
        else:
            self.state = {}

    def save_state(self):
        self._ensure_dir()
        try:
            with open(self.state_file, "w", encoding="utf-8") as f:
                json.dump(self.state, f, indent=2, ensure_ascii=False)
        except Exception as e:
            logger.error(f"[Plugins] Failed to save plugins state: {e}")

    def is_sub_theme_enabled(self, theme_id: str) -> bool:
        """Check if a subscription theme is currently available and provided by an active plugin."""
        if not theme_id or theme_id.lower() == "classic":
            return True
        self.discover_plugins()
        for plugin in self.plugins.values():
            if plugin.enabled and plugin.sub_themes:
                for st in plugin.sub_themes:
                    st_id = st.get("id") if isinstance(st, dict) else st
                    if st_id and str(st_id).lower() == theme_id.lower():
                        return True
        return False

    def check_dependencies(self, plugin_id: str) -> Dict[str, Any]:
        """Check if all dependencies for a plugin are satisfied (installed and enabled)."""
        plugin = self.get_plugin_or_404(plugin_id)
        missing: List[str] = []
        disabled: List[str] = []
        satisfied: List[str] = []

        for dep_id in plugin.dependencies:
            if dep_id not in self.plugins:
                missing.append(dep_id)
            elif not self.plugins[dep_id].enabled:
                disabled.append(dep_id)
            else:
                satisfied.append(dep_id)

        return {
            "ok": len(missing) == 0 and len(disabled) == 0,
            "missing": missing,
            "disabled": disabled,
            "satisfied": satisfied,
        }

    def get_dependents(self, plugin_id: str) -> List[str]:
        """Get list of active plugin IDs that depend on the given plugin."""
        dependents: List[str] = []
        for pid, p in self.plugins.items():
            if pid != plugin_id and p.enabled and plugin_id in p.dependencies:
                dependents.append(pid)
        return dependents

    def get_load_order(self) -> List[Plugin]:
        """Topologically sort plugins according to dependencies (core and independent first)."""
        visited = set()
        visiting = set()
        order: List[Plugin] = []

        def dfs(pid: str):
            if pid in visiting:
                logger.warning(f"[Plugins] Circular dependency detected involving plugin '{pid}'")
                return
            if pid in visited:
                return
            visiting.add(pid)
            plugin = self.plugins.get(pid)
            if plugin:
                for dep_id in plugin.dependencies:
                    if dep_id in self.plugins:
                        dfs(dep_id)
                visited.add(pid)
                order.append(plugin)
            visiting.remove(pid)

        # Sort candidates by level descending first (Core=2, Module=1, Theme=0)
        sorted_plugins = sorted(self.plugins.values(), key=lambda p: p.level, reverse=True)
        for p in sorted_plugins:
            if p.id not in visited:
                dfs(p.id)

        return order

    @staticmethod
    def _find_api_file(plugin_dir: Path):
        if (plugin_dir / "api" / "router.py").is_file():
            return plugin_dir / "api" / "router.py", None
        elif (plugin_dir / "api.py").is_file():
            return plugin_dir / "api.py", None
        elif (plugin_dir / "api" / "__init__.py").is_file():
            return plugin_dir / "api" / "__init__.py", [str(plugin_dir / "api")]
        return None, None

    def discover_plugins(self) -> Dict[str, Plugin]:
        self._ensure_dir()
        self.load_state()
        discovered: Dict[str, Plugin] = {}

        if not self.plugins_path.is_dir():
            return discovered

        for item in self.plugins_path.iterdir():
            if not item.is_dir() or item.name.startswith((".", "_")):
                continue

            plugin_id = item.name
            manifest_file = item / "manifest.json"
            manifest = {}

            if manifest_file.is_file():
                try:
                    with open(manifest_file, "r", encoding="utf-8") as f:
                        manifest = json.load(f)
                except Exception as e:
                    logger.error(f"[Plugins] Error parsing manifest for {plugin_id}: {e}")

            plugin_id = manifest.get("id", plugin_id)
            name = manifest.get("name", plugin_id.replace("_", " ").title())
            version = manifest.get("version", "1.0.0")

            # Resolve Level & Type (Level 0: Theme, Level 1: Module, Level 2: Core)
            manifest_level = manifest.get("level")
            raw_type = str(manifest.get("type", "module")).strip().lower()

            if manifest_level is not None:
                try:
                    level = int(manifest_level)
                    level = max(0, min(2, level))
                    plugin_type = LEVEL_NAMES.get(level, "module")
                except (ValueError, TypeError):
                    level = LEVEL_MAP.get(raw_type, LEVEL_MODULE)
                    plugin_type = LEVEL_NAMES.get(level, "module")
            else:
                level = LEVEL_MAP.get(raw_type, LEVEL_MODULE)
                plugin_type = LEVEL_NAMES.get(level, "module")

            description = manifest.get("description", "")
            author = manifest.get("author", "")

            # Enabled flag: state takes precedence over manifest default
            default_enabled = manifest.get("enabled", True)
            enabled = self.state.get(plugin_id, default_enabled)

            capabilities: List[str] = []

            # 1. Theme Capability (Available for all levels >= 0)
            theme_file = None
            manifest_theme = manifest.get("theme_css") or manifest.get("css")
            if manifest_theme and (item / manifest_theme).is_file():
                theme_file = manifest_theme
            else:
                for candidate in ["theme.css", "style.css", "styles.css"]:
                    if (item / candidate).is_file():
                        theme_file = candidate
                        break
            if theme_file or level == LEVEL_THEME:
                capabilities.append("theme")

            # 2. Config & Settings Capability (Available for levels >= 1)
            settings = manifest.get("settings") or manifest.get("settings_schema")
            has_config_file = (item / "config.json").is_file() or bool(manifest.get("default_config"))
            has_config = (has_config_file or bool(settings)) and level >= LEVEL_MODULE
            if has_config_file and level >= LEVEL_MODULE:
                capabilities.append("config")
            if settings and level >= LEVEL_MODULE:
                capabilities.append("settings")

            # 3. API Capability (Available for levels >= 1)
            api_file, _ = self._find_api_file(item)
            has_api = (api_file is not None) and (level >= LEVEL_MODULE)
            if has_api:
                capabilities.append("api")
            elif api_file is not None and level < LEVEL_MODULE:
                logger.warning(f"[Plugins] Plugin '{plugin_id}' has API files but level={level} (theme) prohibits backend execution. API skipped.")

            # 4. UI Capability (Available for levels >= 1)
            ui = manifest.get("ui") if level >= LEVEL_MODULE else None
            ui_dir = item / "ui"
            has_ui_files = ui_dir.is_dir() and level >= LEVEL_MODULE
            ui_url = f"/api/plugins/{plugin_id}/ui" if has_ui_files else ""
            if (ui or has_ui_files) and level >= LEVEL_MODULE:
                capabilities.append("ui")

            # 5. Background Jobs & System Privileges (Available for level 2: core)
            jobs_file = None
            for j_candidate in ["jobs.py", "tasks.py"]:
                if (item / j_candidate).is_file():
                    jobs_file = j_candidate
                    break
            has_jobs = (jobs_file is not None) and (level >= LEVEL_CORE)
            if has_jobs:
                capabilities.append("jobs")
            elif jobs_file is not None and level < LEVEL_CORE:
                logger.warning(f"[Plugins] Plugin '{plugin_id}' has jobs.py but level={level} is below core (2). Background jobs skipped.")

            if level >= LEVEL_CORE:
                capabilities.append("core")

            # Check Icon (png/svg/jpg/webp/jpeg with up to 512 max resolution)
            icon_file = None
            icon_url = ""
            manifest_icon = manifest.get("icon")

            if manifest_icon and isinstance(manifest_icon, str):
                if manifest_icon.startswith(("http://", "https://", "data:")):
                    icon_url = manifest_icon
                    icon_file = manifest_icon
                elif (item / manifest_icon).is_file():
                    icon_file = manifest_icon
                    icon_url = f"/api/plugins/{plugin_id}/icon"

            if not icon_url:
                for candidate in ["icon.svg", "icon.png", "icon.jpg", "icon.jpeg", "icon.webp", "logo.svg", "logo.png", "logo.jpg"]:
                    if (item / candidate).is_file():
                        icon_file = candidate
                        icon_url = f"/api/plugins/{plugin_id}/icon"
                        break

            # Check Documentation (README.md, docs.md, manifest)
            docs = ""
            for doc_file in ["README.md", "readme.md", "README.txt", "docs.md"]:
                p = item / doc_file
                if p.is_file():
                    try:
                        with open(p, "r", encoding="utf-8") as f:
                            docs = f.read()
                        break
                    except Exception as e:
                        logger.warning(f"[Plugins] Could not read docs for {plugin_id}: {e}")

            if not docs and manifest.get("docs"):
                docs = str(manifest.get("docs"))
            elif not docs and manifest.get("documentation"):
                docs = str(manifest.get("documentation"))

            admin_tabs = manifest.get("admin_tabs")
            if admin_tabs is None and isinstance(ui, dict):
                admin_tabs = ui.get("admin_tabs")

            # Resolve Dependencies (List of plugin IDs this plugin relies on)
            raw_deps = manifest.get("dependencies") or manifest.get("depends_on") or manifest.get("deps") or []
            if isinstance(raw_deps, str):
                plugin_deps = [d.strip() for d in raw_deps.split(",") if d.strip()]
            elif isinstance(raw_deps, list):
                plugin_deps = [str(d).strip() for d in raw_deps if str(d).strip()]
            else:
                plugin_deps = []

            plugin = Plugin(
                id=plugin_id,
                name=name,
                version=version,
                type=plugin_type,
                level=level,
                description=description,
                author=author,
                enabled=enabled,
                path=str(item),
                capabilities=capabilities,
                has_api=has_api,
                api_url=f"/api/plugins/{plugin_id}" if has_api else "",
                ui=ui,
                ui_url=ui_url,
                icon=icon_file,
                icon_url=icon_url,
                docs=docs,
                admin_tabs=admin_tabs,
                has_config=has_config,
                settings=settings,
                theme_css=theme_file,
                has_jobs=has_jobs,
                sub_themes=manifest.get("sub_themes"),
                dependencies=plugin_deps,
                manifest=manifest,
            )
            discovered[plugin_id] = plugin

        self.plugins = discovered
        return self.plugins

    def load_plugin_api(self, plugin: Plugin, force: bool = False):
        if not plugin.enabled and not force:
            return
        if plugin.level < LEVEL_MODULE:
            return

        plugin_dir = Path(plugin.path)

        # Mount static UI if plugin has a ui/ folder
        ui_dir = plugin_dir / "ui"
        if ui_dir.is_dir() and self.app:
            try:
                from fastapi.staticfiles import StaticFiles
                mount_path = f"/api/plugins/{plugin.id}/ui"
                if not any(getattr(route, "path", None) == mount_path for route in getattr(self.app, "routes", [])):
                    self.app.mount(mount_path, StaticFiles(directory=str(ui_dir), html=True), name=f"plugin_{plugin.id}_ui")
                    logger.info(f"[Plugins] Mounted static UI for {plugin.id} at {mount_path}")
            except Exception as e:
                logger.error(f"[Plugins] Failed to mount static UI for {plugin.id}: {e}")

        if not plugin.has_api:
            return

        api_path, submodule_search_locations = self._find_api_file(plugin_dir)
        module_name = f"marzeta_plugin_{plugin.id}"

        if not api_path:
            return

        try:
            # Ensure plugin folder and api folder are in sys.path (append to avoid shadowing core modules)
            if str(plugin_dir) not in sys.path:
                sys.path.append(str(plugin_dir))
            if (plugin_dir / "api").is_dir() and str(plugin_dir / "api") not in sys.path:
                sys.path.append(str(plugin_dir / "api"))

            if submodule_search_locations:
                spec = importlib.util.spec_from_file_location(
                    module_name, str(api_path), submodule_search_locations=submodule_search_locations
                )
            else:
                spec = importlib.util.spec_from_file_location(module_name, str(api_path))

            if spec and spec.loader:
                mod = importlib.util.module_from_spec(spec)
                sys.modules[module_name] = mod
                spec.loader.exec_module(mod)
                plugin.module = mod

                # Look for router or app
                router = getattr(mod, "router", None)
                if isinstance(router, APIRouter):
                    plugin.router = router
                elif hasattr(mod, "get_router") and callable(mod.get_router):
                    plugin.router = mod.get_router()

                # Mount router to FastAPI app if initialized and not already registered
                if plugin.router and self.app:
                    mount_prefix = f"/api/plugins/{plugin.id}"
                    already_mounted = any(
                        getattr(r, "path", "").startswith(mount_prefix)
                        for r in getattr(self.app, "routes", [])
                    )
                    if not already_mounted:
                        self.app.include_router(
                            plugin.router,
                            prefix=mount_prefix,
                            tags=[f"Plugin: {plugin.name}"],
                            dependencies=[Depends(ensure_plugin_enabled(plugin.id))],
                        )
                        logger.info(f"[Plugins] Dynamically mounted router for {plugin.id} at {mount_prefix}")

                # Call optional setup hook
                if hasattr(mod, "setup") and callable(mod.setup) and self.app:
                    try:
                        mod.setup(self.app, plugin)
                    except Exception as err:
                        logger.error(f"[Plugins] setup() failed for {plugin.id}: {err}")

                plugin.error = None
                logger.info(f"[Plugins] Successfully loaded API for plugin: {plugin.id}")
        except Exception as e:
            plugin.error = f"API load error: {e}"
            logger.error(f"[Plugins] Failed to load API for {plugin.id}: {e}", exc_info=True)

    def load_plugin_jobs(self, plugin: Plugin, force: bool = False):
        if not plugin.enabled and not force:
            return
        if not plugin.has_jobs or plugin.level < LEVEL_CORE:
            return

        plugin_dir = Path(plugin.path)
        jobs_file = None
        for candidate in ["jobs.py", "tasks.py"]:
            if (plugin_dir / candidate).is_file():
                jobs_file = plugin_dir / candidate
                break

        if not jobs_file:
            return

        module_name = f"marzeta_plugin_{plugin.id}_jobs"
        try:
            if str(plugin_dir) not in sys.path:
                sys.path.append(str(plugin_dir))

            spec = importlib.util.spec_from_file_location(module_name, str(jobs_file))
            if spec and spec.loader:
                mod = importlib.util.module_from_spec(spec)
                sys.modules[module_name] = mod
                spec.loader.exec_module(mod)
                plugin.jobs_module = mod

                from app import scheduler
                if hasattr(mod, "setup_jobs") and callable(mod.setup_jobs) and scheduler:
                    mod.setup_jobs(scheduler, plugin)
                    logger.info(f"[Plugins] Successfully registered background jobs for core plugin: {plugin.id}")
        except Exception as e:
            logger.error(f"[Plugins] Failed to load jobs for {plugin.id}: {e}", exc_info=True)

    def unload_plugin_jobs(self, plugin: Plugin):
        try:
            from app import scheduler
            if scheduler:
                prefix = f"plugin_{plugin.id}_"
                for job in scheduler.get_jobs():
                    if job.id.startswith(prefix) or job.id == f"plugin_{plugin.id}":
                        scheduler.remove_job(job.id)
                        logger.info(f"[Plugins] Removed scheduled job {job.id} for disabled plugin: {plugin.id}")
        except Exception as e:
            logger.warning(f"[Plugins] Error cleaning up jobs for {plugin.id}: {e}")

    def initialize(self, app: FastAPI):
        self.app = app
        if not PLUGINS_ENABLED:
            logger.info("[Plugins] Plugin system disabled by configuration.")
            return

        self.discover_plugins()

        # Load in dependency-sorted order
        for plugin in self.get_load_order():
            if plugin.enabled:
                if plugin.dependencies:
                    check = self.check_dependencies(plugin.id)
                    if not check["ok"]:
                        logger.warning(
                            f"[Plugins] Plugin '{plugin.id}' has unsatisfied dependencies: "
                            f"missing={check['missing']}, disabled={check['disabled']}"
                        )
                        plugin.error = f"Unsatisfied dependencies: missing {check['missing']}, disabled {check['disabled']}"
                self.load_plugin_api(plugin)
                self.load_plugin_jobs(plugin)

    def toggle_plugin(self, plugin_id: str, enabled: bool) -> Plugin:
        plugin = self.get_plugin_or_404(plugin_id)

        # Enforce dependencies when enabling
        if enabled and plugin.dependencies:
            check = self.check_dependencies(plugin_id)
            if not check["ok"]:
                reasons = []
                if check["missing"]:
                    reasons.append(f"Missing plugin(s): {', '.join(check['missing'])}")
                if check["disabled"]:
                    reasons.append(f"Disabled plugin(s) (must be enabled first): {', '.join(check['disabled'])}")
                raise HTTPException(
                    status_code=400,
                    detail=f"Cannot enable '{plugin.name}': {'; '.join(reasons)}"
                )

        # Enforce dependents when disabling
        if not enabled:
            dependents = self.get_dependents(plugin_id)
            if dependents:
                dep_names = [
                    self.plugins[d].name if d in self.plugins else d
                    for d in dependents
                ]
                raise HTTPException(
                    status_code=400,
                    detail=f"Cannot disable '{plugin.name}': required by active plugin(s): {', '.join(dep_names)} ({', '.join(dependents)}). Disable them first."
                )

        plugin.enabled = enabled
        self.state[plugin_id] = enabled

        # If a dashboard theme is enabled, disable any other active dashboard theme
        if enabled and plugin.theme_css:
            for other_id, other_p in self.plugins.items():
                if other_id != plugin_id and other_p.theme_css and other_p.enabled:
                    other_p.enabled = False
                    self.state[other_id] = False

        # If subscription theme plugin is disabled, rollback page_theme to classic if it used this plugin's themes
        if not enabled and plugin.sub_themes:
            try:
                from app.routers.marzeta_settings import SETTINGS_FILE
                if SETTINGS_FILE.is_file():
                    with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
                        s_data = json.load(f)
                    current_theme = s_data.get("subscription", {}).get("page_theme")
                    plugin_theme_ids = [
                        st.get("id") if isinstance(st, dict) else st
                        for st in plugin.sub_themes
                    ]
                    if current_theme in plugin_theme_ids:
                        s_data["subscription"]["page_theme"] = "classic"
                        with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
                            json.dump(s_data, f, indent=2, ensure_ascii=False)
                        logger.info(f"[Plugins] Rolled back subscription page_theme to classic because plugin '{plugin_id}' was disabled")
            except Exception as e:
                logger.warning(f"[Plugins] Could not rollback page_theme to classic: {e}")

        self.save_state()

        if enabled:
            if self.app:
                self.load_plugin_api(plugin)
            self.load_plugin_jobs(plugin)
        else:
            self.unload_plugin_jobs(plugin)

        return plugin

    def reload(self, app: Optional[FastAPI] = None):
        target_app = app or self.app
        self.discover_plugins()
        if target_app:
            for plugin in self.get_load_order():
                if plugin.enabled:
                    if plugin.dependencies:
                        check = self.check_dependencies(plugin.id)
                        if not check["ok"]:
                            plugin.error = f"Unsatisfied dependencies: missing {check['missing']}, disabled {check['disabled']}"
                    self.load_plugin_api(plugin)
                    self.load_plugin_jobs(plugin)
                else:
                    self.unload_plugin_jobs(plugin)
        return self.plugins

    def import_plugin(self, zip_bytes: bytes) -> Plugin:
        self._ensure_dir()
        try:
            zf = zipfile.ZipFile(io.BytesIO(zip_bytes))
        except Exception as e:
            raise ValueError(f"Invalid ZIP archive: {e}")

        # Check for manifest.json at root or inside top-level directory
        manifest_member = None
        prefix = ""
        for name in zf.namelist():
            parts = Path(name).parts
            if len(parts) == 1 and parts[0] == "manifest.json":
                manifest_member = name
                prefix = ""
                break
            elif len(parts) == 2 and parts[1] == "manifest.json":
                manifest_member = name
                prefix = parts[0] + "/"
                break

        if not manifest_member:
            raise ValueError("ZIP archive must contain manifest.json at root or in top-level directory")

        try:
            with zf.open(manifest_member) as mf:
                manifest_data = json.load(mf)
        except Exception as e:
            raise ValueError(f"Failed to parse manifest.json: {e}")

        plugin_id = manifest_data.get("id")
        if not plugin_id or not re.match(r"^[a-zA-Z0-9_-]+$", str(plugin_id)):
            raise ValueError("Plugin manifest must contain a valid 'id' (alphanumeric, dashes, underscores)")

        target_dir = self.plugins_path / plugin_id
        target_dir.mkdir(parents=True, exist_ok=True)
        target_dir_resolved = target_dir.resolve()

        try:
            for member in zf.infolist():
                member_path = member.filename
                if prefix and member_path.startswith(prefix):
                    member_path = member_path[len(prefix):]
                if not member_path:
                    continue

                dest_path = (target_dir / member_path).resolve()
                if not dest_path.is_relative_to(target_dir_resolved):
                    continue

                if member.is_dir():
                    dest_path.mkdir(parents=True, exist_ok=True)
                else:
                    dest_path.parent.mkdir(parents=True, exist_ok=True)
                    with zf.open(member) as source, open(dest_path, "wb") as target:
                        shutil.copyfileobj(source, target)
        except Exception as e:
            raise ValueError(f"Failed to extract plugin files: {e}")

        self.reload()
        if plugin_id in self.plugins:
            return self.plugins[plugin_id]
        else:
            raise ValueError("Plugin files extracted, but plugin failed to load. Check server logs.")

    def uninstall_plugin(self, plugin_id: str) -> bool:
        plugin = self.get_plugin_or_404(plugin_id)

        # Check if any other installed plugin requires this plugin
        dependents = [
            p.name if p.name else p.id
            for p in self.plugins.values()
            if plugin_id in p.dependencies
        ]
        if dependents:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot uninstall '{plugin.name}': required as a dependency by {', '.join(dependents)}. Uninstall or remove dependencies from them first."
            )

        self.unload_plugin_jobs(plugin)
        plugin_path = Path(plugin.path).resolve()
        if plugin_path.is_dir() and plugin_path.is_relative_to(self.plugins_path.resolve()):
            shutil.rmtree(plugin_path)

        # Clean sys.path and sys.modules (including submodules)
        for path_str in [str(plugin_path), str(plugin_path / "api")]:
            if path_str in sys.path:
                sys.path.remove(path_str)

        module_prefix = f"marzeta_plugin_{plugin_id}"
        for mod_name in list(sys.modules.keys()):
            if mod_name == module_prefix or mod_name.startswith(f"{module_prefix}."):
                sys.modules.pop(mod_name, None)

        self.plugins.pop(plugin_id, None)
        self.state.pop(plugin_id, None)
        self.save_state()
        self.reload()
        return True


plugin_manager = PluginManager()
