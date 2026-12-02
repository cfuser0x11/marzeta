import json
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException
import config
from app.models.admin import Admin
from app.models.marzeta_settings import (
    AntiCensorshipSettings,
    MarzetaSettings,
    SecuritySettings,
    SubscriptionSettings,
    TelegramSettings,
    WebhookSettings,
)
from app.utils import responses

router = APIRouter(tags=["Marzeta"], prefix="/api/marzeta", responses={401: responses._401})

SETTINGS_FILE = (
    Path("/var/lib/marzban/marzeta_settings.json")
    if Path("/var/lib/marzban").is_dir()
    else Path("./marzeta_settings.json")
)


def get_default_settings() -> MarzetaSettings:
    """Build default settings from config.py environment variables."""
    admin_id_str = ""
    if isinstance(config.TELEGRAM_ADMIN_ID, list):
        admin_id_str = ", ".join(str(i) for i in config.TELEGRAM_ADMIN_ID)
    elif config.TELEGRAM_ADMIN_ID:
        admin_id_str = str(config.TELEGRAM_ADMIN_ID)

    webhook_addr_str = ""
    if isinstance(config.WEBHOOK_ADDRESS, list):
        webhook_addr_str = ", ".join(config.WEBHOOK_ADDRESS)
    elif config.WEBHOOK_ADDRESS:
        webhook_addr_str = str(config.WEBHOOK_ADDRESS)

    return MarzetaSettings(
        subscription=SubscriptionSettings(
            url_prefix=config.XRAY_SUBSCRIPTION_URL_PREFIX or "",
            path=config.XRAY_SUBSCRIPTION_PATH or "sub",
            update_interval=str(config.SUB_UPDATE_INTERVAL or "12"),
            profile_title=config.SUB_PROFILE_TITLE or "Subscription",
            support_url=config.SUB_SUPPORT_URL or "https://t.me/",
            page_theme=getattr(config, "SUBSCRIPTION_PAGE_THEME", "classic"),
        ),
        telegram=TelegramSettings(
            api_token=config.TELEGRAM_API_TOKEN or "",
            admin_id=admin_id_str,
            logger_channel_id=int(config.TELEGRAM_LOGGER_CHANNEL_ID or 0),
            proxy_url=config.TELEGRAM_PROXY_URL or "",
        ),
        webhook=WebhookSettings(
            address=webhook_addr_str,
            secret=config.WEBHOOK_SECRET or "",
        ),
        anticensorship=AntiCensorshipSettings(
            default_vless_flow=config.TELEGRAM_DEFAULT_VLESS_FLOW or "xtls-rprx-vision",
            fragment_setting="",
            noise_setting="",
            ech_setting="",
            finalmask_setting="",
        ),
        security=SecuritySettings(
            jwt_expire_minutes=int(config.JWT_ACCESS_TOKEN_EXPIRE_MINUTES or 1440),
            allowed_origins=", ".join(config.ALLOWED_ORIGINS) if isinstance(config.ALLOWED_ORIGINS, list) else str(config.ALLOWED_ORIGINS),
            docs_enabled=bool(config.DOCS),
            users_autodelete_days=int(config.USERS_AUTODELETE_DAYS or -1),
        ),
    )


def load_persistent_settings() -> MarzetaSettings:
    defaults = get_default_settings().model_dump()
    if SETTINGS_FILE.is_file():
        try:
            with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
                saved = json.load(f)
            # Deep merge saved into defaults
            for section, values in saved.items():
                if section in defaults and isinstance(values, dict):
                    defaults[section].update(values)
        except Exception:
            pass
    return MarzetaSettings(**defaults)


@router.get("/settings", response_model=MarzetaSettings)
def get_marzeta_settings(admin: Admin = Depends(Admin.get_current)):
    """Retrieve all Marzeta control center settings."""
    return load_persistent_settings()


@router.put("/settings", response_model=MarzetaSettings)
def update_marzeta_settings(
    settings: MarzetaSettings,
    admin: Admin = Depends(Admin.get_current),
):
    """Save modified Marzeta control center settings."""
    if not admin.is_sudo:
        raise HTTPException(status_code=403, detail="Sudo privileges required to update settings")
    data = settings.model_dump()
    try:
        SETTINGS_FILE.parent.mkdir(parents=True, exist_ok=True)
        with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        return settings
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save settings: {e}")
