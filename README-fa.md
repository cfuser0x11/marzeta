<p align="center">
  <img src="./docs/assets/logo_wider_gap.svg" alt="Marzeta Logo" width="760" />
</p>

<p align="center">
    پلتفرم یکپارچه مدیریت پروکسی و عبور از فیلترینگ مبتنی بر <a href="https://github.com/XTLS/Xray-core">Xray-core</a>
</p>

<p align="center">
    ساخته شده بر پایه <a href="https://github.com/gozargah/marzban">Marzban</a> با موتور افزونه‌های ماژولار، مرکز کنترل Marzeta، قابلیت‌های ضدسانسور Xray v26+ و قالب‌های صفحه اشتراک.
</p>

<p align="center">
  <a href="https://github.com/cfuser0x11/marzeta/actions/workflows/ci.yml" target="_blank"><img src="https://img.shields.io/github/actions/workflow/status/cfuser0x11/marzeta/ci.yml?branch=marzeta&style=flat-square&label=CI" alt="CI Status" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/cfuser0x11/marzeta?style=flat-square" alt="License" /></a>
</p>

<p align="center">
  <a href="./README.md">English</a> /
  <a href="./README-fa.md">فارسی</a> /
  <a href="./README-zh-cn.md">简体中文</a> /
  <a href="./README-ru.md">Русский</a>
</p>

<p align="center">
  <img src="./docs/screenshots/preview.png" alt="Marzeta screenshots" width="760" />
</p>

## فهرست مطالب

- [معرفی](#معرفی)
  - [امکانات جدید در Marzeta](#امکانات-جدید-در-marzeta)
  - [ویژگی‌های اصلی](#ویژگی‌های-اصلی)
- [شروع سریع (توسعه)](#شروع-سریع-توسعه)
- [راهنمای نصب](#راهنمای-نصب)
- [سیستم افزونه‌ها](#سیستم-افزونه‌ها)
- [پیکربندی](#پیکربندی)
- [API](#api)
- [ربات تلگرام](#ربات-تلگرام)
- [CLI](#cli)
- [نودها](#نودها)
- [اعلان‌های Webhook](#اعلان‌های-webhook)
- [مجوز](#مجوز)

# معرفی

**Marzeta** یک پلتفرم مدیریت پروکسی است که با Python (FastAPI, SQLAlchemy, Alembic) و React (TypeScript, Chakra UI, Vite) و بر پایه [Xray-core](https://github.com/XTLS/Xray-core) ساخته شده است. این پروژه معماری Marzban را با مرکز کنترل یکپارچه، موتور افزونه‌های سه‌سطحی، قابلیت‌های ضدسانسور Xray v26+ و صفحات اشتراک قابل شخصی‌سازی گسترش می‌دهد.

## امکانات جدید در Marzeta

- **مرکز کنترل Marzeta (`/#/marzeta`, `/api/marzeta/settings`)**:
  - رابط وب یکپارچه برای تنظیم **اشتراک‌ها**، **ربات تلگرام و Webhook**، پیش‌فرض‌های **ضدسانسور Xray Core** و تنظیمات **امنیت / سیستم**.
  - ذخیره پایدار تنظیمات در `marzeta_settings.json` بدون نیاز به ویرایش و راه‌اندازی مجدد `.env`.
- **موتور افزونه‌های ماژولار (`/#/plugins`, `./plugins/`)**:
  - معماری دسترسی سه‌سطحی (**سطح 0: Theme**، **سطح 1: Module**، **سطح 2: Core**).
  - تولید خودکار فرم‌های تنظیمات Chakra UI از `config.json` به همراه **ویرایشگر Raw JSON**.
  - ثبت خودکار مسیرهای FastAPI در `/api/plugins/<plugin_id>/`.
  - برای جزئیات بیشتر [راهنمای توسعه افزونه](./plugins/README.md) را مطالعه کنید.
- **قابلیت‌های Xray v26+ و ضدسانسور**:
  - پشتیبانی از پروتکل **Hysteria2** (`xray_api/proto/proxy/hysteria`).
  - تنظیمات هر هاست شامل **Fragment** (`fragment_setting`)، **Noise** (`noise_setting`)، **ECH** (`ech_setting`)، **Finalmask / Sudoku** (`finalmask_setting`)، **Pinned Peer Cert SHA-256** (`pinned_peer_cert_sha256`)، **Verify Peer Cert by Name** (`verify_peer_cert_by_name`)، **Random User-Agent**، **Use SNI as Host** و **Mux**.
- **قالب‌های صفحه اشتراک (`app/templates/subscription/`)**:
  - قالب‌های آماده قابل انتخاب: `classic`، `modern_dark`، `minimal_glass`، `aurora_nord` (و همچنین قالب‌های `marzban_classic`، `marzban_flow` و `minimal_sub`).
- **سیستم طراحی و ابزارهای توسعه**:
  - مستندات کامل رابط کاربری در [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).
  - فایل‌های آماده `docker-compose.dev.yml` و `.env.dev` برای توسعه محلی.

## ویژگی‌های اصلی

- **رابط کاربری React** با حالت روشن/تاریک و پشتیبانی از چند زبان (EN, FA, RU, ZH)
- **REST API** کامل همراه با Swagger UI (`/docs`) و ReDoc (`/redoc`)
- پشتیبانی از **چند نود** برای زیرساخت‌های توزیع‌شده
- پشتیبانی از پروتکل‌های **VMess**، **VLESS** (شامل XTLS Vision)، **Trojan**، **Shadowsocks** و **Hysteria2**
- **چند پروتکل** و **چند اینباند** برای هر کاربر به همراه پشتیبانی از **Fallbacks**
- محدودیت **حجم** و **تاریخ انقضا** و بازنشانی **دوره‌ای** مصرف (روزانه، هفتگی، ماهانه و غیره)
- **لینک اشتراک** سازگار با **V2Ray / Xray**، **Sing-box**، **Clash / ClashMeta** و **Outline**
- تولید خودکار **لینک اتصال** و **QR کد**
- پایش سیستم، **آمار ترافیک** و فایل قابل تنظیم `xray_config.json`
- **ربات تلگرام** و **رابط خط فرمان (CLI)** یکپارچه

# شروع سریع (توسعه)

اجرای محلی Marzeta با Docker Compose:

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
docker compose -f docker-compose.dev.yml up --build
```

محیط توسعه از `.env.dev` (`DEBUG=True`، `DOCS=True`، نام کاربری/رمز پیش‌فرض `admin` / `admin`) استفاده می‌کند و پنل را روی `http://localhost:8000/dashboard/` و مستندات API را روی `http://localhost:8000/docs` در دسترس قرار می‌دهد.

# راهنمای نصب

### نصب دستی

1. **Xray-core** را روی سرور نصب کنید (مثلاً از طریق [Xray-install](https://github.com/XTLS/Xray-install)):

```bash
bash -c "$(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)" @ install
```

2. مخزن را کلون کرده و وابستگی‌های پایتون را نصب کنید (Python 3.12 پیشنهاد می‌شود):

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
python3 -m pip install -r requirements.txt
```

3. مایگریشن‌های پایگاه داده را اجرا کنید:

```bash
alembic upgrade head
```

4. متغیرهای محیطی را پیکربندی کنید:

```bash
cp .env.example .env
# فایل .env را ویرایش کنید (SUDO_USERNAME، SUDO_PASSWORD، XRAY_EXECUTABLE_PATH و غیره)
```

5. Marzeta را اجرا کنید:

```bash
python3 main.py
```

به‌صورت پیش‌فرض داشبورد در `http://127.0.0.1:8000/dashboard/` قابل دسترس است.

### نصب با Docker

```bash
docker compose up -d
```

# سیستم افزونه‌ها

Marzeta از افزونه‌های مستقل در مسیر `./plugins/<plugin_id>/` پشتیبانی می‌کند (قابل تنظیم با `PLUGINS_PATH` و `PLUGINS_ENABLED`).

| سطح | نوع | امکانات |
|---|---|---|
| **Level 0** | `theme` | پالت‌های CSS سفارشی، متغیرهای حالت روشن/تاریک Chakra UI |
| **Level 1** | `module` | Theme + روتر FastAPI `api/router.py`، `config.json`، فرم تنظیمات خودکار، صفحات سفارشی |
| **Level 2** | `core` | Module + `jobs.py` (APScheduler)، دسترسی gRPC به Xray-core، دکمه‌های هدر، هوک `setup()` |

برای ساخت افزونه [plugins/README.md](./plugins/README.md) را ببینید.

# پیکربندی

تنظیمات از طریق متغیرهای محیطی، فایل `.env` یا به‌صورت پویا از **مرکز کنترل Marzeta** (`/#/marzeta`) قابل اعمال هستند:

| متغیر | توضیحات |
|---|---|
| `SUDO_USERNAME` | نام کاربری مدیر کل |
| `SUDO_PASSWORD` | رمز عبور مدیر کل |
| `SQLALCHEMY_DATABASE_URL` | آدرس پایگاه داده (SQLite, MySQL, MariaDB, PostgreSQL) |
| `UVICORN_HOST` | هاست برای اجرای سرویس (پیش‌فرض: `0.0.0.0`) |
| `UVICORN_PORT` | پورت سرویس (پیش‌فرض: `8000`) |
| `UVICORN_UDS` | اتصال از طریق سوکت یونیکس |
| `UVICORN_SSL_CERTFILE` | مسیر گواهینامه SSL برای HTTPS |
| `UVICORN_SSL_KEYFILE` | مسیر کلید خصوصی SSL برای HTTPS |
| `UVICORN_SSL_CA_TYPE` | نوع مرجع گواهی SSL: `public` یا `private` (پیش‌فرض: `public`) |
| `DASHBOARD_PATH` | مسیر داشبورد (پیش‌فرض: `/dashboard/`) |
| `XRAY_JSON` | مسیر فایل تنظیمات Xray JSON (پیش‌فرض: `./xray_config.json`) |
| `XRAY_EXECUTABLE_PATH` | مسیر فایل اجرایی Xray (پیش‌فرض: `/usr/local/bin/xray`) |
| `XRAY_ASSETS_PATH` | مسیر فایل‌های geo مربوط به Xray (پیش‌فرض: `/usr/local/share/xray`) |
| `XRAY_SUBSCRIPTION_URL_PREFIX` | پیشوند آدرس لینک اشتراک |
| `XRAY_SUBSCRIPTION_PATH` | مسیر لینک اشتراک (پیش‌فرض: `sub`) |
| `XRAY_FALLBACKS_INBOUND_TAG` | تگ اینباند دارای fallback |
| `XRAY_EXCLUDE_INBOUND_TAGS` | تگ اینباندهایی که از لینک کاربران حذف می‌شوند (با فاصله جدا شوند) |
| `PLUGINS_PATH` | مسیر پوشه افزونه‌های Marzeta (پیش‌فرض: `./plugins`) |
| `PLUGINS_ENABLED` | فعال یا غیرفعال کردن موتور افزونه‌ها (پیش‌فرض: `True`) |
| `SUBSCRIPTION_PAGE_THEME` | قالب صفحه اشتراک: `classic`، `modern_dark`، `minimal_glass`، `aurora_nord` |
| `SUBSCRIPTION_PAGE_TEMPLATE` | مسیر قالب سفارشی صفحه اشتراک (پیش‌فرض: `subscription/index.html`) |
| `CUSTOM_TEMPLATES_DIRECTORY` | پوشه قالب‌های سفارشی |
| `TELEGRAM_API_TOKEN` | توکن ربات تلگرام |
| `TELEGRAM_ADMIN_ID` | شناسه‌های عددی ادمین تلگرام (جدا شده با کاما) |
| `TELEGRAM_LOGGER_CHANNEL_ID` | شناسه کانال تلگرام برای لاگ‌های سیستم |
| `TELEGRAM_PROXY_URL` | آدرس پروکسی برای ربات تلگرام |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | مدت اعتبار توکن دسترسی به دقیقه (`0` = نامحدود، پیش‌فرض: `1440`) |
| `DOCS` | فعال‌سازی Swagger UI (`/docs`) و ReDoc (`/redoc`) (پیش‌فرض: `False`) |
| `DEBUG` | فعال‌سازی حالت دیباگ (پیش‌فرض: `False`) |
| `WEBHOOK_ADDRESS` | آدرس‌های Webhook جدا شده با کاما برای رویدادهای کاربران |
| `WEBHOOK_SECRET` | کلید محرمانه در هدر `x-webhook-secret` |
| `USERS_AUTODELETE_DAYS` | حذف خودکار کاربران منقضی‌شده پس از N روز (`-1` = غیرفعال) |
| `USE_CUSTOM_JSON_DEFAULT` | فعال‌سازی کانفیگ JSON سفارشی برای همه کلاینت‌های پشتیبانی‌شده (پیش‌فرض: `False`) |
| `USE_CUSTOM_JSON_FOR_V2RAYN` | کانفیگ JSON سفارشی برای v2rayN (پیش‌فرض: `False`) |
| `USE_CUSTOM_JSON_FOR_V2RAYNG` | کانفیگ JSON سفارشی برای v2rayNG (پیش‌فرض: `False`) |
| `USE_CUSTOM_JSON_FOR_STREISAND` | کانفیگ JSON سفارشی برای Streisand (پیش‌فرض: `False`) |
| `USE_CUSTOM_JSON_FOR_HAPP` | کانفیگ JSON سفارشی برای Happ (پیش‌فرض: `False`) |

# API

Marzeta یک REST API کامل ارائه می‌دهد. با فعال کردن `DOCS=True` مستندات تعاملی در `/docs` (Swagger UI) و `/redoc` در دسترس خواهد بود.

# ربات تلگرام

برای فعال‌سازی ربات تلگرام:

1. مقدار `TELEGRAM_API_TOKEN` را با توکن دریافتی از [@botfather](https://t.me/botfather) تنظیم کنید.
2. مقدار `TELEGRAM_ADMIN_ID` را با شناسه عددی تلگرام خود (از [@userinfobot](https://t.me/userinfobot)) پر کنید.

# CLI

مدیریت مدیران، کاربران و وظایف سیستم با `marzban-cli.py`:

```bash
python3 marzban-cli.py --help
```

جزئیات بیشتر در [cli/README.md](./cli/README.md).

# نودها

Marzeta از نودهای توزیع‌شده (`app/xray/node.py`) برای استقرار چندمنطقه‌ای، توزیع بار و محاسبه ضریب مصرف پشتیبانی می‌کند.

# اعلان‌های Webhook

با تنظیم `WEBHOOK_ADDRESS` (و در صورت نیاز `WEBHOOK_SECRET`)، درخواست‌های POST برای رویدادهایی مانند `user_created`، `user_updated`، `user_deleted`، `user_limited`، `user_expired`، `user_disabled` و `user_enabled` ارسال می‌شوند.

# مجوز

تحت مجوز [AGPL-3.0](./LICENSE) منتشر شده است.
