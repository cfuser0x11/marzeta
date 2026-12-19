<p align="center">
  <img src="./docs/assets/logo_wider_gap.svg" alt="Marzeta Logo" width="760" />
</p>

<p align="center">
    Единая платформа управления прокси и обхода блокировок на базе <a href="https://github.com/XTLS/Xray-core">Xray-core</a>
</p>

<p align="center">
    Построена на <a href="https://github.com/gozargah/marzban">Marzban</a> с модульным движком плагинов, Центром управления Marzeta, антицензурными функциями Xray v26+ и темами страниц подписки.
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

## Содержание

- [Обзор](#обзор)
  - [Что нового в Marzeta](#что-нового-в-marzeta)
  - [Основные возможности](#основные-возможности)
- [Быстрый старт (разработка)](#быстрый-старт-разработка)
- [Руководство по установке](#руководство-по-установке)
- [Система плагинов](#система-плагинов)
- [Конфигурация](#конфигурация)
- [API](#api)
- [Telegram-бот](#telegram-бот)
- [CLI](#cli)
- [Ноды](#ноды)
- [Webhook-уведомления](#webhook-уведомления)
- [Лицензия](#лицензия)

# Обзор

**Marzeta** — платформа для управления прокси, созданная на Python (FastAPI, SQLAlchemy, Alembic) и React (TypeScript, Chakra UI, Vite) на базе [Xray-core](https://github.com/XTLS/Xray-core). Она расширяет архитектуру Marzban единым Центром управления, трёхуровневым движком плагинов, антицензурными возможностями Xray v26+ и настраиваемыми страницами подписки.

## Что нового в Marzeta

- **Центр управления Marzeta (`/#/marzeta`, `/api/marzeta/settings`)**:
  - Единый веб-интерфейс для настройки **Подписок**, **Telegram-бота и Webhook**, параметров **Xray Core Anti-Censorship** по умолчанию и **Безопасности / Системы**.
  - Настройки сохраняются в `marzeta_settings.json` и применяются без ручного перезапуска `.env`.
- **Модульный движок плагинов (`/#/plugins`, `./plugins/`)**:
  - Трёхуровневая модель прав (**Уровень 0: Theme**, **Уровень 1: Module**, **Уровень 2: Core**).
  - Автоматическая генерация форм настроек Chakra UI из `config.json` и встроенный **Raw JSON Editor**.
  - Автоматическое подключение FastAPI-роутеров по пути `/api/plugins/<plugin_id>/`.
  - Подробнее см. в [руководстве по разработке плагинов](./plugins/README.md).
- **Xray v26+ и антицензурные функции**:
  - Поддержка протокола **Hysteria2** (`xray_api/proto/proxy/hysteria`).
  - Настройки на уровне хоста: **Fragment** (`fragment_setting`), **Noise** (`noise_setting`), **ECH** (`ech_setting`), **Finalmask / Sudoku** (`finalmask_setting`), **Pinned Peer Cert SHA-256** (`pinned_peer_cert_sha256`), **Verify Peer Cert by Name** (`verify_peer_cert_by_name`), **Random User-Agent**, **Use SNI as Host** и **Mux**.
- **Темы страницы подписки (`app/templates/subscription/`)**:
  - Встроенные темы: `classic`, `modern_dark`, `minimal_glass`, `aurora_nord` (а также шаблоны `marzban_classic`, `marzban_flow` и `minimal_sub`).
- **Дизайн-система и инструменты разработчика**:
  - Формализованная спецификация UI в [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md).
  - Готовые `docker-compose.dev.yml` и `.env.dev` для локальной разработки.

## Основные возможности

- Встроенный **React Web UI** со светлой/тёмной темой и мультиязычностью (EN, FA, RU, ZH)
- Полноценный **REST API** с документацией Swagger UI (`/docs`) и ReDoc (`/redoc`)
- Поддержка **нескольких нод** для распределённой инфраструктуры
- Протоколы: **VMess**, **VLESS** (включая XTLS Vision), **Trojan**, **Shadowsocks** и **Hysteria2**
- **Мультипротокол** и **мультиинбаунд** на одного пользователя, поддержка **Fallbacks**
- Ограничения по **трафику** и **сроку действия**, а также **периодический** сброс трафика (ежедневно, еженедельно, ежемесячно и т.д.)
- **Ссылки подписки**, совместимые с **V2Ray / Xray**, **Sing-box**, **Clash / ClashMeta** и **Outline**
- Автоматическая генерация **Share-ссылок** и **QR-кодов**
- Мониторинг системы, **статистика трафика** и настраиваемый `xray_config.json`
- Встроенный **Telegram-бот** и **интерфейс командной строки (CLI)**

# Быстрый старт (разработка)

Запуск Marzeta локально через Docker Compose:

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
docker compose -f docker-compose.dev.yml up --build
```

Конфигурация для разработки использует `.env.dev` (`DEBUG=True`, `DOCS=True`, логин/пароль по умолчанию `admin` / `admin`) и открывает панель по адресу `http://localhost:8000/dashboard/`, а API-документацию — на `http://localhost:8000/docs`.

# Руководство по установке

### Ручная установка

1. Установите **Xray-core** (например, через [Xray-install](https://github.com/XTLS/Xray-install)):

```bash
bash -c "$(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)" @ install
```

2. Клонируйте репозиторий и установите Python-зависимости (рекомендуется Python 3.12):

```bash
git clone https://github.com/cfuser0x11/marzeta.git
cd marzeta
python3 -m pip install -r requirements.txt
```

3. Выполните миграции базы данных:

```bash
alembic upgrade head
```

4. Настройте переменные окружения:

```bash
cp .env.example .env
# Отредактируйте .env (задайте SUDO_USERNAME, SUDO_PASSWORD, XRAY_EXECUTABLE_PATH и т.д.)
```

5. Запустите Marzeta:

```bash
python3 main.py
```

По умолчанию панель доступна по адресу `http://127.0.0.1:8000/dashboard/`.

### Установка через Docker

```bash
docker compose up -d
```

# Система плагинов

Marzeta поддерживает автономные плагины в каталоге `./plugins/<plugin_id>/` (настраивается через `PLUGINS_PATH` и `PLUGINS_ENABLED`).

| Уровень | Тип | Возможности |
|---|---|---|
| **Level 0** | `theme` | Пользовательские CSS-палитры, переменные светлой/тёмной темы Chakra UI |
| **Level 1** | `module` | Theme + FastAPI `api/router.py`, `config.json`, автогенерируемый UI настроек, свои страницы |
| **Level 2** | `core` | Module + `jobs.py` (APScheduler), доступ к gRPC Xray-core, кнопки в шапке, хуки `setup()` |

Подробнее о создании и упаковке плагинов читайте в [plugins/README.md](./plugins/README.md).

# Конфигурация

Параметры задаются через переменные окружения, файл `.env` или динамически через **Центр управления Marzeta** (`/#/marzeta`):

| Переменная | Описание |
|---|---|
| `SUDO_USERNAME` | Логин суперадминистратора |
| `SUDO_PASSWORD` | Пароль суперадминистратора |
| `SQLALCHEMY_DATABASE_URL` | URL базы данных (SQLite, MySQL, MariaDB, PostgreSQL) |
| `UVICORN_HOST` | Хост для привязки приложения (по умолчанию: `0.0.0.0`) |
| `UVICORN_PORT` | Порт приложения (по умолчанию: `8000`) |
| `UVICORN_UDS` | Привязка к UNIX domain socket |
| `UVICORN_SSL_CERTFILE` | Файл SSL-сертификата для HTTPS |
| `UVICORN_SSL_KEYFILE` | Файл SSL-ключа для HTTPS |
| `UVICORN_SSL_CA_TYPE` | Тип SSL CA: `public` или `private` (по умолчанию: `public`) |
| `DASHBOARD_PATH` | URL-путь панели управления (по умолчанию: `/dashboard/`) |
| `XRAY_JSON` | Путь к файлу конфигурации Xray JSON (по умолчанию: `./xray_config.json`) |
| `XRAY_EXECUTABLE_PATH` | Путь к бинарнику Xray (по умолчанию: `/usr/local/bin/xray`) |
| `XRAY_ASSETS_PATH` | Путь к geo-файлам Xray (по умолчанию: `/usr/local/share/xray`) |
| `XRAY_SUBSCRIPTION_URL_PREFIX` | Префикс URL подписок |
| `XRAY_SUBSCRIPTION_PATH` | Маршрут подписки (по умолчанию: `sub`) |
| `XRAY_FALLBACKS_INBOUND_TAG` | Тег инбаунда с поддержкой fallbacks |
| `XRAY_EXCLUDE_INBOUND_TAGS` | Теги инбаундов через пробел, исключаемые из ссылок пользователей |
| `PLUGINS_PATH` | Каталог с плагинами Marzeta (по умолчанию: `./plugins`) |
| `PLUGINS_ENABLED` | Включить или отключить движок плагинов (по умолчанию: `True`) |
| `SUBSCRIPTION_PAGE_THEME` | Тема страницы подписки: `classic`, `modern_dark`, `minimal_glass`, `aurora_nord` |
| `SUBSCRIPTION_PAGE_TEMPLATE` | Пользовательский шаблон страницы подписки (по умолчанию: `subscription/index.html`) |
| `CUSTOM_TEMPLATES_DIRECTORY` | Каталог пользовательских шаблонов |
| `TELEGRAM_API_TOKEN` | Токен Telegram-бота |
| `TELEGRAM_ADMIN_ID` | Числовые Telegram ID администраторов через запятую |
| `TELEGRAM_LOGGER_CHANNEL_ID` | ID Telegram-канала для системных логов |
| `TELEGRAM_PROXY_URL` | URL прокси для Telegram-бота |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Время жизни токена доступа в минутах (`0` — бессрочно, по умолчанию: `1440`) |
| `DOCS` | Включить Swagger UI (`/docs`) и ReDoc (`/redoc`) (по умолчанию: `False`) |
| `DEBUG` | Режим отладки (по умолчанию: `False`) |
| `WEBHOOK_ADDRESS` | URL вебхуков через запятую для уведомлений о событиях пользователей |
| `WEBHOOK_SECRET` | Секрет, отправляемый в заголовке `x-webhook-secret` |
| `USERS_AUTODELETE_DAYS` | Автоудаление истёкших пользователей через N дней (`-1` — отключено) |
| `USE_CUSTOM_JSON_DEFAULT` | Включить кастомный JSON-конфиг для всех поддерживаемых клиентов (по умолчанию: `False`) |
| `USE_CUSTOM_JSON_FOR_V2RAYN` | Включить кастомный JSON-конфиг для v2rayN (по умолчанию: `False`) |
| `USE_CUSTOM_JSON_FOR_V2RAYNG` | Включить кастомный JSON-конфиг для v2rayNG (по умолчанию: `False`) |
| `USE_CUSTOM_JSON_FOR_STREISAND` | Включить кастомный JSON-конфиг для Streisand (по умолчанию: `False`) |
| `USE_CUSTOM_JSON_FOR_HAPP` | Включить кастомный JSON-конфиг для Happ (по умолчанию: `False`) |

# API

Marzeta предоставляет полноценный REST API. Установите `DOCS=True`, чтобы открыть интерактивную документацию по адресам `/docs` (Swagger UI) и `/redoc`.

# Telegram-бот

Для включения встроенного Telegram-бота:

1. Укажите в `TELEGRAM_API_TOKEN` токен бота от [@botfather](https://t.me/botfather).
2. Укажите в `TELEGRAM_ADMIN_ID` ваш числовой Telegram ID (можно узнать через [@userinfobot](https://t.me/userinfobot)).

# CLI

Управление администраторами, пользователями и системными задачами доступно через `marzban-cli.py`:

```bash
python3 marzban-cli.py --help
```

Подробнее см. в [cli/README.md](./cli/README.md).

# Ноды

Marzeta поддерживает распределённые ноды (`app/xray/node.py`) для мультирегионального развёртывания, балансировки нагрузки и учёта трафика с коэффициентами.

# Webhook-уведомления

Укажите `WEBHOOK_ADDRESS` (и при необходимости `WEBHOOK_SECRET`), чтобы получать POST-уведомления о событиях: `user_created`, `user_updated`, `user_deleted`, `user_limited`, `user_expired`, `user_disabled`, `user_enabled`.

# Лицензия

Распространяется под лицензией [AGPL-3.0](./LICENSE).
