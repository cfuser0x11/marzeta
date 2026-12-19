<p align="center">
  <img src="./docs/assets/logo_wider_gap.svg" alt="Marzeta Logo" width="480" />
</p>

<h1 align="center">Marzeta</h1>

<p align="center">
    Unified Proxy Management & Anti-Censorship Platform Powered by <a href="https://github.com/XTLS/Xray-core">Xray-core</a>
</p>

<p align="center">
    Built on <a href="https://github.com/gozargah/marzban">Marzban</a> with a Modular Plugin Engine, Marzeta Control Center, Xray v26+ Anti-Censorship features, and Subscription Landing Page Themes.
</p>

<p align="center">
  <a href="./README.md">English</a> /
  <a href="./README-fa.md">فارسی</a> /
  <a href="./README-zh-cn.md">简体中文</a> /
  <a href="./README-ru.md">Русский</a>
</p>

## Table of Contents

- [Overview](#overview)
  - [What's New in Marzeta](#whats-new-in-marzeta)
  - [Core Features](#core-features)
- [Screenshots](#screenshots)
- [Quick Start (Development)](#quick-start-development)
- [Installation Guide](#installation-guide)
- [Plugin System](#plugin-system)
- [Configuration](#configuration)
- [API](#api)
- [Telegram Bot](#telegram-bot)
- [CLI](#cli)
- [Node](#node)
- [Webhook Notifications](#webhook-notifications)
- [License](#license)

# Overview

**Marzeta** is a proxy management platform built using Python (FastAPI, SQLAlchemy, Alembic) and React (TypeScript, Chakra UI, Vite), powered by [Xray-core](https://github.com/XTLS/Xray-core). It extends the Marzban architecture with a unified Control Center, a three-tier Plugin Engine, Xray v26+ anti-censorship capabilities, and customizable subscription landing pages.

## What's New in Marzeta

- **Marzeta Control Center (`/#/marzeta`, `/api/marzeta/settings`)**:
  - Unified web interface to configure **Subscriptions**, **Telegram Bot & Webhooks**, **Xray Core Anti-Censorship** defaults, and **Security / System** settings.
  - Persistent settings stored in `marzeta_settings.json` without requiring manual `.env` restarts.
- **Modular Plugin Engine (`/#/plugins`, `./plugins/`)**:
  - Three-tier capability architecture (**Level 0: Theme**, **Level 1: Module**, **Level 2: Core**).
  - Auto-generated Chakra UI settings forms from `config.json` plus a built-in **Raw JSON Editor**.
  - Automatic FastAPI router mounting under `/api/plugins/<plugin_id>/`.
  - See the [Plugin Development Guide](./plugins/README.md) for full details.
- **Xray v26+ & Anti-Censorship Features**:
  - **Hysteria2** protocol support (`xray_api/proto/proxy/hysteria`).
  - Per-host anti-censorship & TLS hardening options: **Fragment** (`fragment_setting`), **Noise** (`noise_setting`), **ECH** (`ech_setting`), **Finalmask / Sudoku** (`finalmask_setting`), **Pinned Peer Cert SHA-256** (`pinned_peer_cert_sha256`), **Verify Peer Cert by Name** (`verify_peer_cert_by_name`), **Random User-Agent**, **Use SNI as Host**, and **Mux**.
- **Subscription Landing Page Themes (`app/templates/subscription/`)**:
  - Built-in selectable themes: `classic`, `modern_dark`, `minimal_glass`, `aurora_nord` (as well as `marzban_classic`, `marzban_flow`, and `minimal_sub` templates).
- **Design System & Developer Tooling**:
  - Formalized UI specification in [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).
  - Ready-to-use `docker-compose.dev.yml` and `.env.dev` for local development.

## Core Features

- Built-in **React Web UI** with Light/Dark modes and multi-language support (EN, FA, RU, ZH)
- Full **REST API** backend with Swagger UI (`/docs`) and ReDoc (`/redoc`)
- **Multiple Nodes** support for distributed infrastructure
- Protocols: **VMess**, **VLESS** (including XTLS Vision), **Trojan**, **Shadowsocks**, and **Hysteria2**
- **Multi-protocol** & **Multi-inbound** per user, **Fallbacks** support
- **Traffic** and **expiry date** limits, plus **periodic** traffic resets (daily, weekly, monthly, etc.)
- **Subscription links** compatible with **V2Ray / Xray**, **Sing-box**, **Clash / ClashMeta**, and **Outline**
- Automated **Share link** and **QR code** generation
- System monitoring, **traffic statistics**, and customizable `xray_config.json`
- Integrated **Telegram Bot** and **Command Line Interface (CLI)**

# Screenshots

### Dashboard
<p align="center">
  <img src="./docs/screenshots/02_dashboard.png" alt="Marzeta Dashboard" width="800" />
</p>

### Marzeta Control Center
<p align="center">
  <img src="./docs/screenshots/03_marzeta_settings.png" alt="Marzeta Control Center" width="800" />
</p>

### Plugin Manager
<p align="center">
  <img src="./docs/screenshots/04_plugins.png" alt="Marzeta Plugins" width="800" />
</p>

### Login
<p align="center">
  <img src="./docs/screenshots/01_login.png" alt="Marzeta Login" width="800" />
</p>

# Quick Start (Development)

Run Marzeta locally with Docker Compose:

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
docker compose -f docker-compose.dev.yml up --build
```

The development setup uses `.env.dev` (`DEBUG=True`, `DOCS=True`, default admin `admin` / `admin`) and exposes the dashboard at `http://localhost:8000/dashboard/` and API docs at `http://localhost:8000/docs`.

# Installation Guide

### Manual Install

1. Install **Xray-core** on your machine (e.g., via [Xray-install](https://github.com/XTLS/Xray-install)):

```bash
bash -c "$(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)" @ install
```

2. Clone the repository and install Python dependencies (Python 3.12 recommended):

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
python3 -m pip install -r requirements.txt
```

3. Run database migrations:

```bash
alembic upgrade head
```

4. Configure environment variables:

```bash
cp .env.example .env
# Edit .env (set SUDO_USERNAME, SUDO_PASSWORD, XRAY_EXECUTABLE_PATH, etc.)
```

5. Start Marzeta:

```bash
python3 main.py
```

By default, the dashboard is available at `http://127.0.0.1:8000/dashboard/`.

### Docker Install

```bash
docker compose up -d
```

# Plugin System

Marzeta supports autonomous plugins located in `./plugins/<plugin_id>/` (configured via `PLUGINS_PATH` and `PLUGINS_ENABLED`).

| Level | Type | Capabilities |
|---|---|---|
| **Level 0** | `theme` | Custom CSS palettes, Chakra UI Light/Dark variables |
| **Level 1** | `module` | Theme + FastAPI `api/router.py`, `config.json`, auto-generated settings UI, custom pages |
| **Level 2** | `core` | Module + `jobs.py` (APScheduler), Xray-core gRPC access, header actions, `setup()` hooks |

Read [plugins/README.md](./plugins/README.md) to learn how to build and package plugins.

# Configuration

Settings can be configured via environment variables, `.env`, or dynamically through the **Marzeta Control Center** (`/#/marzeta`):

| Variable | Description |
|---|---|
| `SUDO_USERNAME` | Superuser's username |
| `SUDO_PASSWORD` | Superuser's password |
| `SQLALCHEMY_DATABASE_URL` | Database URL (SQLite, MySQL, MariaDB, PostgreSQL) |
| `UVICORN_HOST` | Bind application to this host (default: `0.0.0.0`) |
| `UVICORN_PORT` | Bind application to this port (default: `8000`) |
| `UVICORN_UDS` | Bind application to a UNIX domain socket |
| `UVICORN_SSL_CERTFILE` | SSL certificate file for HTTPS |
| `UVICORN_SSL_KEYFILE` | SSL key file for HTTPS |
| `UVICORN_SSL_CA_TYPE` | SSL CA type: `public` or `private` (default: `public`) |
| `DASHBOARD_PATH` | Dashboard URL path (default: `/dashboard/`) |
| `XRAY_JSON` | Path to Xray JSON config file (default: `./xray_config.json`) |
| `XRAY_EXECUTABLE_PATH` | Path to Xray binary (default: `/usr/local/bin/xray`) |
| `XRAY_ASSETS_PATH` | Path to Xray geo assets (default: `/usr/local/share/xray`) |
| `XRAY_SUBSCRIPTION_URL_PREFIX` | Prefix of subscription URLs |
| `XRAY_SUBSCRIPTION_PATH` | Subscription route path (default: `sub`) |
| `XRAY_FALLBACKS_INBOUND_TAG` | Tag of the inbound that includes fallbacks |
| `XRAY_EXCLUDE_INBOUND_TAGS` | Space-separated inbound tags excluded from user links |
| `PLUGINS_PATH` | Directory containing Marzeta plugins (default: `./plugins`) |
| `PLUGINS_ENABLED` | Enable or disable the plugin engine (default: `True`) |
| `SUBSCRIPTION_PAGE_THEME` | Subscription landing theme: `classic`, `modern_dark`, `minimal_glass`, `aurora_nord` |
| `SUBSCRIPTION_PAGE_TEMPLATE` | Custom subscription page template (default: `subscription/index.html`) |
| `CUSTOM_TEMPLATES_DIRECTORY` | Customized templates directory |
| `TELEGRAM_API_TOKEN` | Telegram Bot API token |
| `TELEGRAM_ADMIN_ID` | Comma-separated numeric Telegram Admin IDs |
| `TELEGRAM_LOGGER_CHANNEL_ID` | Telegram channel ID for system logs |
| `TELEGRAM_PROXY_URL` | Proxy URL for Telegram Bot |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime in minutes (`0` = infinite, default: `1440`) |
| `DOCS` | Enable Swagger UI (`/docs`) and ReDoc (`/redoc`) (default: `False`) |
| `DEBUG` | Enable debug mode (default: `False`) |
| `WEBHOOK_ADDRESS` | Comma-separated webhook URLs for user event notifications |
| `WEBHOOK_SECRET` | Secret sent in `x-webhook-secret` header |
| `USERS_AUTODELETE_DAYS` | Auto-delete expired users after N days (`-1` = disabled) |
| `USE_CUSTOM_JSON_DEFAULT` | Enable custom JSON config for all supported clients (default: `False`) |
| `USE_CUSTOM_JSON_FOR_V2RAYN` | Enable custom JSON config for v2rayN (default: `False`) |
| `USE_CUSTOM_JSON_FOR_V2RAYNG` | Enable custom JSON config for v2rayNG (default: `False`) |
| `USE_CUSTOM_JSON_FOR_STREISAND` | Enable custom JSON config for Streisand (default: `False`) |
| `USE_CUSTOM_JSON_FOR_HAPP` | Enable custom JSON config for Happ (default: `False`) |

# API

Marzeta exposes a full REST API. Enable `DOCS=True` to access interactive documentation at `/docs` (Swagger UI) and `/redoc`.

# Telegram Bot

To enable the integrated Telegram bot:

1. Set `TELEGRAM_API_TOKEN` to your bot token from [@botfather](https://t.me/botfather).
2. Set `TELEGRAM_ADMIN_ID` to your numeric Telegram ID (from [@userinfobot](https://t.me/userinfobot)).

# CLI

Manage admins, users, and system tasks using `marzban-cli.py`:

```bash
python3 marzban-cli.py --help
```

See [cli/README.md](./cli/README.md) for details.

# Node

Marzeta supports distributed nodes (`app/xray/node.py`) for multi-location deployments, load distribution, and traffic coefficient accounting.

# Webhook Notifications

Set `WEBHOOK_ADDRESS` (and optionally `WEBHOOK_SECRET`) to receive POST notifications for events such as `user_created`, `user_updated`, `user_deleted`, `user_limited`, `user_expired`, `user_disabled`, and `user_enabled`.

# License

Published under [AGPL-3.0](./LICENSE).
