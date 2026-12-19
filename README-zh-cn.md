<p align="center">
  <img src="./docs/assets/logo_wider_gap.svg" alt="Marzeta Logo" width="760" />
</p>

<p align="center">
    基于 <a href="https://github.com/XTLS/Xray-core">Xray-core</a> 的一体化代理管理与抗审查平台
</p>

<p align="center">
    基于 <a href="https://github.com/gozargah/marzban">Marzban</a> 构建，提供模块化插件引擎、Marzeta 控制中心、Xray v26+ 抗审查特性与订阅落地页主题。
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

## 目录

- [概览](#概览)
  - [Marzeta 新特性](#marzeta-新特性)
  - [核心功能](#核心功能)
- [快速开始（开发环境）](#快速开始开发环境)
- [安装指南](#安装指南)
- [插件系统](#插件系统)
- [配置说明](#配置说明)
- [API](#api)
- [Telegram 机器人](#telegram-机器人)
- [CLI](#cli)
- [节点](#节点)
- [Webhook 通知](#webhook-通知)
- [许可证](#许可证)

# 概览

**Marzeta** 是基于 Python（FastAPI、SQLAlchemy、Alembic）和 React（TypeScript、Chakra UI、Vite）构建的代理管理平台，由 [Xray-core](https://github.com/XTLS/Xray-core) 驱动。它在 Marzban 架构之上扩展了统一控制中心、三层插件引擎、Xray v26+ 抗审查能力以及可定制的订阅落地页。

## Marzeta 新特性

- **Marzeta 控制中心 (`/#/marzeta`, `/api/marzeta/settings`)**：
  - 统一 Web 界面管理 **订阅设置**、**Telegram 机器人与 Webhook**、**Xray Core 抗审查默认参数** 及 **安全/系统设置**。
  - 配置持久化至 `marzeta_settings.json`，无需手动修改 `.env` 并重启服务。
- **模块化插件引擎 (`/#/plugins`, `./plugins/`)**：
  - 三层权限架构（**Level 0: Theme**、**Level 1: Module**、**Level 2: Core**）。
  - 基于 `config.json` 自动生成 Chakra UI 设置表单，并内置 **Raw JSON Editor**。
  - 自动在 `/api/plugins/<plugin_id>/` 下挂载 FastAPI 路由。
  - 详见 [插件开发指南](./plugins/README.md)。
- **Xray v26+ 与抗审查特性**：
  - 支持 **Hysteria2** 协议 (`xray_api/proto/proxy/hysteria`)。
  - 单节点/Host 级别抗审查与 TLS 加固参数：**Fragment** (`fragment_setting`)、**Noise** (`noise_setting`)、**ECH** (`ech_setting`)、**Finalmask / Sudoku** (`finalmask_setting`)、**Pinned Peer Cert SHA-256** (`pinned_peer_cert_sha256`)、**Verify Peer Cert by Name** (`verify_peer_cert_by_name`)、**Random User-Agent**、**Use SNI as Host** 与 **Mux**。
- **订阅落地页主题 (`app/templates/subscription/`)**：
  - 内置可选主题：`classic`、`modern_dark`、`minimal_glass`、`aurora_nord`（以及 `marzban_classic`、`marzban_flow`、`minimal_sub` 模板）。
- **设计系统与开发工具**：
  - 完整的 UI 规范文档：[DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)。
  - 开箱即用的本地开发配置：`docker-compose.dev.yml` 与 `.env.dev`。

## 核心功能

- 内置 **React Web UI**，支持浅色/深色模式及多语言（EN、FA、RU、ZH）
- 完整的 **REST API** 后端，提供 Swagger UI (`/docs`) 与 ReDoc (`/redoc`)
- 支持 **多节点** 分布式部署
- 支持 **VMess**、**VLESS**（含 XTLS Vision）、**Trojan**、**Shadowsocks** 与 **Hysteria2** 协议
- 单用户 **多协议** 与 **多入站**，支持 **Fallbacks**
- 支持 **流量** 与 **到期时间** 限制，以及 **周期性** 流量重置（每日、每周、每月等）
- **订阅链接** 兼容 **V2Ray / Xray**、**Sing-box**、**Clash / ClashMeta** 与 **Outline**
- 自动生成 **分享链接** 与 **二维码**
- 系统监控、**流量统计** 与可自定义的 `xray_config.json`
- 集成 **Telegram 机器人** 与 **命令行工具 (CLI)**

# 快速开始（开发环境）

使用 Docker Compose 在本地运行 Marzeta：

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
docker compose -f docker-compose.dev.yml up --build
```

开发环境默认使用 `.env.dev`（`DEBUG=True`、`DOCS=True`，默认管理员 `admin` / `admin`），面板地址为 `http://localhost:8000/dashboard/`，API 文档地址为 `http://localhost:8000/docs`。

# 安装指南

### 手动安装

1. 安装 **Xray-core**（例如通过 [Xray-install](https://github.com/XTLS/Xray-install)）：

```bash
bash -c "$(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)" @ install
```

2. 克隆仓库并安装 Python 依赖（推荐 Python 3.12）：

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
python3 -m pip install -r requirements.txt
```

3. 执行数据库迁移：

```bash
alembic upgrade head
```

4. 配置环境变量：

```bash
cp .env.example .env
# 编辑 .env（设置 SUDO_USERNAME、SUDO_PASSWORD、XRAY_EXECUTABLE_PATH 等）
```

5. 启动 Marzeta：

```bash
python3 main.py
```

默认面板访问地址为 `http://127.0.0.1:8000/dashboard/`。

### Docker 安装

```bash
docker compose up -d
```

# 插件系统

Marzeta 支持位于 `./plugins/<plugin_id>/` 的独立插件（可通过 `PLUGINS_PATH` 和 `PLUGINS_ENABLED` 配置）。

| 级别 | 类型 | 能力 |
|---|---|---|
| **Level 0** | `theme` | 自定义 CSS 配色、Chakra UI 浅色/深色主题变量 |
| **Level 1** | `module` | Theme + FastAPI `api/router.py`、`config.json`、自动生成设置界面、自定义页面 |
| **Level 2** | `core` | Module + `jobs.py` (APScheduler)、Xray-core gRPC 访问、顶栏操作按钮、`setup()` 钩子 |

请参阅 [plugins/README.md](./plugins/README.md) 了解插件开发与打包方式。

# 配置说明

配置可通过环境变量、`.env` 文件或 **Marzeta 控制中心** (`/#/marzeta`) 动态修改：

| 变量 | 说明 |
|---|---|
| `SUDO_USERNAME` | 超级管理员用户名 |
| `SUDO_PASSWORD` | 超级管理员密码 |
| `SQLALCHEMY_DATABASE_URL` | 数据库连接字符串（SQLite、MySQL、MariaDB、PostgreSQL） |
| `UVICORN_HOST` | 监听主机地址（默认：`0.0.0.0`） |
| `UVICORN_PORT` | 监听端口（默认：`8000`） |
| `UVICORN_UDS` | 绑定 UNIX 域套接字 |
| `UVICORN_SSL_CERTFILE` | HTTPS SSL 证书路径 |
| `UVICORN_SSL_KEYFILE` | HTTPS SSL 私钥路径 |
| `UVICORN_SSL_CA_TYPE` | SSL CA 类型：`public` 或 `private`（默认：`public`） |
| `DASHBOARD_PATH` | 控制面板路径（默认：`/dashboard/`） |
| `XRAY_JSON` | Xray JSON 配置文件路径（默认：`./xray_config.json`） |
| `XRAY_EXECUTABLE_PATH` | Xray 可执行文件路径（默认：`/usr/local/bin/xray`） |
| `XRAY_ASSETS_PATH` | Xray geo 资源目录（默认：`/usr/local/share/xray`） |
| `XRAY_SUBSCRIPTION_URL_PREFIX` | 订阅链接 URL 前缀 |
| `XRAY_SUBSCRIPTION_PATH` | 订阅路由路径（默认：`sub`） |
| `XRAY_FALLBACKS_INBOUND_TAG` | 包含 fallbacks 的入站标签 |
| `XRAY_EXCLUDE_INBOUND_TAGS` | 从用户链接中排除的入站标签（空格分隔） |
| `PLUGINS_PATH` | Marzeta 插件目录（默认：`./plugins`） |
| `PLUGINS_ENABLED` | 启用或禁用插件引擎（默认：`True`） |
| `SUBSCRIPTION_PAGE_THEME` | 订阅页主题：`classic`、`modern_dark`、`minimal_glass`、`aurora_nord` |
| `SUBSCRIPTION_PAGE_TEMPLATE` | 自定义订阅页模板（默认：`subscription/index.html`） |
| `CUSTOM_TEMPLATES_DIRECTORY` | 自定义模板目录 |
| `TELEGRAM_API_TOKEN` | Telegram 机器人 API Token |
| `TELEGRAM_ADMIN_ID` | Telegram 管理员数字 ID（逗号分隔） |
| `TELEGRAM_LOGGER_CHANNEL_ID` | 系统日志 Telegram 频道 ID |
| `TELEGRAM_PROXY_URL` | Telegram 机器人代理地址 |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | 访问令牌有效期（分钟，`0` 表示永不过期，默认：`1440`） |
| `DOCS` | 启用 Swagger UI (`/docs`) 与 ReDoc (`/redoc`)（默认：`False`） |
| `DEBUG` | 启用调试模式（默认：`False`） |
| `WEBHOOK_ADDRESS` | 用户事件通知 Webhook 地址（逗号分隔） |
| `WEBHOOK_SECRET` | 随请求头 `x-webhook-secret` 发送的密钥 |
| `USERS_AUTODELETE_DAYS` | 过期 N 天后自动删除用户（`-1` 表示禁用） |
| `USE_CUSTOM_JSON_DEFAULT` | 为所有支持的客户端启用自定义 JSON 配置（默认：`False`） |
| `USE_CUSTOM_JSON_FOR_V2RAYN` | 为 v2rayN 启用自定义 JSON 配置（默认：`False`） |
| `USE_CUSTOM_JSON_FOR_V2RAYNG` | 为 v2rayNG 启用自定义 JSON 配置（默认：`False`） |
| `USE_CUSTOM_JSON_FOR_STREISAND` | 为 Streisand 启用自定义 JSON 配置（默认：`False`） |
| `USE_CUSTOM_JSON_FOR_HAPP` | 为 Happ 启用自定义 JSON 配置（默认：`False`） |

# API

Marzeta 提供完整的 REST API。将 `DOCS=True` 即可访问 `/docs` (Swagger UI) 与 `/redoc` 交互式文档。

# Telegram 机器人

启用内置 Telegram 机器人：

1. 将 `TELEGRAM_API_TOKEN` 设为从 [@botfather](https://t.me/botfather) 获取的 Token。
2. 将 `TELEGRAM_ADMIN_ID` 设为您的 Telegram 数字 ID（可通过 [@userinfobot](https://t.me/userinfobot) 获取）。

# CLI

通过 `marzban-cli.py` 管理管理员、用户和系统任务：

```bash
python3 marzban-cli.py --help
```

详情请见 [cli/README.md](./cli/README.md)。

# 节点

Marzeta 支持分布式节点（`app/xray/node.py`），用于多地区部署、负载均衡及流量倍率统计。

# Webhook 通知

设置 `WEBHOOK_ADDRESS`（及可选的 `WEBHOOK_SECRET`）即可接收以下用户事件的 POST 通知：`user_created`、`user_updated`、`user_deleted`、`user_limited`、`user_expired`、`user_disabled`、`user_enabled`。

# 许可证

基于 [AGPL-3.0](./LICENSE) 许可证发布。
