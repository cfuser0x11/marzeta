import base64
from datetime import datetime
from functools import lru_cache
from typing import Any, Union

import jinja2

from config import CUSTOM_TEMPLATES_DIRECTORY

from .filters import CUSTOM_FILTERS

template_directories = ["app/templates"]
if CUSTOM_TEMPLATES_DIRECTORY:
    # User's templates have priority over default templates
    template_directories.insert(0, CUSTOM_TEMPLATES_DIRECTORY)


from functools import lru_cache
from typing import Any, Union


@lru_cache(maxsize=2048)
def _cached_happ_crypt(target_url: str, ver: str) -> str:
    # 1. First check SQLite database
    try:
        from app.db import GetDB
        from sqlalchemy import text
        with GetDB() as db:
            row = db.execute(
                text("SELECT happ_link FROM happ_crypt_cache WHERE url = :u AND version = :v"),
                {"u": target_url, "v": ver}
            ).fetchone()
            if row and row[0]:
                return row[0]
    except Exception:
        pass

    # 2. Generate if not in DB
    link = None
    try:
        from plugins.happ.api.router import call_happ_crypto_api, rsa_encrypt_crypt4
        if ver == "crypt5":
            res = call_happ_crypto_api(target_url, version="crypt5")
            if res and res.get("happ_link") and "crypt5" in res["happ_link"]:
                link = res["happ_link"]
        if not link:
            link = rsa_encrypt_crypt4(target_url)
    except Exception:
        pass

    if not link:
        link = f"happ://add/{target_url}"

    # 3. Store into SQLite DB permanently
    try:
        from app.db import GetDB
        from sqlalchemy import text
        with GetDB() as db:
            db.execute(
                text("INSERT OR REPLACE INTO happ_crypt_cache (url, happ_link, version) VALUES (:u, :l, :v)"),
                {"u": target_url, "l": link, "v": ver}
            )
            db.commit()
    except Exception:
        pass

    return link


def to_happ_crypt(url: Any, version: Union[str, None] = None, provider_id: str = "") -> str:
    """Universal template helper to format Happ encrypted or fallback link with in-memory caching."""
    try:
        from plugins.happ.api.router import load_config
        cfg = load_config()
        ver = version or cfg.get("crypt_version", "crypt5")
        pid = provider_id or cfg.get("provider_id", "")
        target_url = str(url).strip()
        if pid:
            sep = "&" if "?" in target_url else "?"
            target_url = f"{target_url}{sep}providerid={pid}"
        return _cached_happ_crypt(target_url, ver)
    except Exception:
        pass
    return f"happ://add/{url}"


def get_happ_config():
    try:
        from plugins.happ.api.router import load_config
        return load_config()
    except Exception:
        return {}


def get_plugin_config(plugin_id: str) -> dict:
    try:
        import json
        from pathlib import Path
        from app.plugins.manager import plugin_manager
        p = plugin_manager.plugins.get(plugin_id)
        if p:
            cfg_path = Path(p.path) / "config.json"
            if cfg_path.is_file():
                with open(cfg_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            return p.manifest.get("default_config", {})
        from config import PLUGINS_PATH
        cfg_path = Path(PLUGINS_PATH) / plugin_id / "config.json"
        if cfg_path.is_file():
            with open(cfg_path, "r", encoding="utf-8") as f:
                return json.load(f)
        return {}
    except Exception:
        return {}


env = jinja2.Environment(loader=jinja2.FileSystemLoader(template_directories))
env.filters.update(CUSTOM_FILTERS)
env.filters['happ_crypt'] = to_happ_crypt
env.filters['b64encode'] = lambda s: base64.b64encode(s.encode('utf-8') if isinstance(s, str) else s).decode('utf-8')
env.globals['now'] = datetime.utcnow
env.globals['to_happ_crypt'] = to_happ_crypt
env.globals['get_happ_config'] = get_happ_config
env.globals['get_plugin_config'] = get_plugin_config


def render_template(template: str, context: Union[dict, None] = None) -> str:
    return env.get_template(template).render(context or {})
