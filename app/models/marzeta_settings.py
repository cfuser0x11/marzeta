from pydantic import BaseModel, Field


class SubscriptionSettings(BaseModel):
    url_prefix: str = Field(default="", description="Base subscription URL prefix (e.g. https://sub.domain.com)")
    path: str = Field(default="sub", description="Subscription route path (e.g. sub)")
    update_interval: str = Field(default="12", description="Profile update interval in hours")
    profile_title: str = Field(default="Subscription", description="Profile title displayed in client applications")
    support_url: str = Field(default="https://t.me/", description="Support link shown in client apps")
    page_theme: str = Field(default="classic", description="Landing page theme: classic, modern_dark, minimal_glass, aurora_nord")


class TelegramSettings(BaseModel):
    api_token: str = Field(default="", description="Telegram Bot API Token")
    admin_id: str = Field(default="", description="Comma-separated Telegram Admin IDs")
    logger_channel_id: int = Field(default=0, description="Telegram channel ID for system logs")
    proxy_url: str = Field(default="", description="Proxy URL for Telegram Bot (socks5://...)")


class WebhookSettings(BaseModel):
    address: str = Field(default="", description="Comma-separated Webhook endpoint URLs")
    secret: str = Field(default="", description="Webhook secret header (x-webhook-secret)")


class AntiCensorshipSettings(BaseModel):
    default_vless_flow: str = Field(default="xtls-rprx-vision", description="Default flow for VLESS inbounds")
    fragment_setting: str = Field(default="", description="Default packet fragmentation rule")
    noise_setting: str = Field(default="", description="Default noise packet injection parameters")
    ech_setting: str = Field(default="", description="Default ECH force-query domain")
    finalmask_setting: str = Field(default="", description="Default Finalmask / Sudoku parameters")


class SecuritySettings(BaseModel):
    jwt_expire_minutes: int = Field(default=1440, description="JWT access token expiry in minutes")
    allowed_origins: str = Field(default="*", description="Allowed CORS origins comma-separated")
    docs_enabled: bool = Field(default=True, description="Enable /docs and /redoc API documentation")
    users_autodelete_days: int = Field(default=-1, description="Days after expiry to auto-delete users (-1 = disabled)")


class MarzetaSettings(BaseModel):
    subscription: SubscriptionSettings = Field(default_factory=SubscriptionSettings)
    telegram: TelegramSettings = Field(default_factory=TelegramSettings)
    webhook: WebhookSettings = Field(default_factory=WebhookSettings)
    anticensorship: AntiCensorshipSettings = Field(default_factory=AntiCensorshipSettings)
    security: SecuritySettings = Field(default_factory=SecuritySettings)
