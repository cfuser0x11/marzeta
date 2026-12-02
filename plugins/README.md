# Руководство по разработке плагинов для Marzeta

В Marzeta реализована модульная система плагинов (**Plugin Engine**). Каждый плагин представляет собой автономный пакет с собственным **бэкендом API** на FastAPI и параметрической конфигурацией, полностью интегрированной в панель управления Marzeta через единый полноэкранный раздел **Plugins**.

Настройки плагина редактируются непосредственно в нативном интерфейсе панели Marzeta (дизайн-система Chakra UI), а параметры сохраняются в `config.json` плагина.

---

## 📁 Структура директории плагина

Все плагины размещаются в папке `./plugins/` в корне проекта (путь настраивается через переменную `PLUGINS_PATH` в `config.py` или `.env`).

Каждый плагин располагается в собственной подпапке со следующей структурой:

```text
plugins/
└── <plugin_id>/
    ├── manifest.json       # Обязательный файл манифеста с описанием плагина
    ├── config.json         # Файл параметров конфигурации (редактируется в панели Marzeta)
    └── api/                # Бэкенд плагина (FastAPI Router)
        ├── __init__.py     # Экспортирует router
        └── router.py       # Маршруты и бизнес-логика API
```

---

## 🏛️ Архитектура уровней и возможностей (Capability Levels)

В Marzeta действует трехуровневая модель возможностей (**Level 0 ➔ Level 1 ➔ Level 2**). Каждый следующий уровень наследует 100% возможностей предыдущего уровня и расширяет потолок прав.

При этом **все фичи внутри уровня на 100% опциональны**: плагин берет ровно те компоненты, которые нужны для его конкретной задачи.

```text
▲  УРОВЕНЬ 2: CORE    (Ядро Marzeta, Xray-core, фоновые задачи jobs.py, кнопки в шапке)
│      ▲
│      │  наследует возможности модуля и темы
│      │
├── УРОВЕНЬ 1: MODULE  (FastAPI Router, config.json, settings-формы, пользовательский UI)
│      ▲
│      │  наследует возможности темы
│      │
└── УРОВЕНЬ 0: THEME   (CSS-палитра, переменные Chakra UI, dual-variant Light/Dark)
```

### Уровни доступа:

| Уровень | Тип (`type`) | Назначение | Доступные возможности (все опциональны) |
|---|---|---|---|
| **Level 0** | `theme` | Темы оформления | `theme_css`, палитра цветов, переключение тем. Без бэкенд-кода. |
| **Level 1** | `module` | Прикладные модули | Наследует `theme` + `api/router.py`, `config.json`, `settings`, кастомный UI (`ui`). |
| **Level 2** | `core` | Системные модули | Наследует `module` + `jobs.py` (APScheduler), gRPC к Xray-core, кнопки в шапке (`ui.location: "header"`), хуки `setup()`. |

---

## ⚙️ 1. Манифест плагина (`manifest.json`)

Файл `manifest.json` определяет базовые метаданные плагина:

```json
{
  "id": "my_custom_plugin",
  "name": "Custom Plugin Name",
  "version": "1.0.0",
  "level": 1,
  "type": "module",
  "description": "Краткое описание того, что делает ваш плагин",
  "author": "Ваше имя / команда",
  "enabled": true
}
```

### Поля манифеста:
| Поле | Тип | Описание |
|---|---|---|
| `id` | string | Уникальный идентификатор плагина (латиница, цифры, дефис, подчеркивание). Используется в URL маршрутов. |
| `name` | string | Читаемое название плагина для отображения в панели управления. |
| `version` | string | Версия плагина (семантическое версионирование, например `1.0.0`). |
| `level` | integer | Уровень доступа: `0` (Theme), `1` (Module), `2` (Core). |
| `type` | string | Альтернативное имя уровня: `"theme"`, `"module"` или `"core"`. |
| `description`| string | Описание функционала плагина. |
| `author` | string | Автор или разработчик. |
| `enabled` | boolean | Начальный статус (активен или выключен по умолчанию). |

---

## ⚙️ 2. Конфигурация и параметры (`config.json`)

Файл `config.json` содержит параметры, которыми управляет администратор в панели Marzeta:

```json
{
  "refresh_interval_seconds": 10,
  "alert_threshold": 85,
  "telegram_notify": true,
  "endpoint_host": "1.1.1.1"
}
```

### Как это работает в интерфейсе:
1. Панель Marzeta автоматически считывает ключи и типы значений (`boolean`, `number`, `string`).
2. Генерирует соответствующие контролы (Chakra UI `Switch`, `Input type="number"`, `Input type="text"`).
3. Также доступен **Raw JSON Editor** для произвольного редактирования и добавления новых ключей.
4. При нажатии кнопки **Save Settings** конфигурация сохраняется в `config.json` на диске и сразу доступна бэкенду плагина.

---

## 🔌 3. Бэкенд API (`plugin/api`)

Бэкенд плагина пишется на Python с использованием стандартных возможностей **FastAPI**.

### Пример роутера `plugins/<plugin_id>/api/router.py`:
```python
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.models.admin import Admin
from app.db import Session, get_db

router = APIRouter()

class EchoRequest(BaseModel):
    text: str

@router.get("/status")
def get_status(admin: Admin = Depends(Admin.get_current)):
    """
    Эндпоинт, доступный только авторизованным администраторам.
    """
    return {
        "status": "ok",
        "admin_user": admin.username,
        "is_sudo": admin.is_sudo
    }

@router.post("/echo")
def post_echo(payload: EchoRequest):
    """
    Пример POST-запроса с валидацией через Pydantic.
    """
    return {"reply": f"Received: {payload.text}"}
```

В `plugins/<plugin_id>/api/__init__.py`:
```python
from .router import router

__all__ = ["router"]
```

### Маршрутизация эндпоинтов:
Все эндпоинты плагина автоматически монтируются Marzeta по стандартному префиксу:
```
/api/plugins/<plugin_id>/<путь_из_роутера>
```
Например:
- `GET /api/plugins/my_custom_plugin/status`
- `POST /api/plugins/my_custom_plugin/echo`

### Доступ к компонентам Marzeta:
Изнутри плагина доступен весь контекст ядра:
- **База данных**: `from app.db import get_db, Session, crud`
- **Модели пользователей и админов**: `from app.models.admin import Admin`, `from app.models.user import User`
- **Xray Core**: `from app import xray`
- **Конфигурация**: `from config import DEBUG, XRAY_JSON, ...`

---

## 📡 4. Системные эндпоинты управления плагинами

| Метод | URL | Описание | Доступ |
|---|---|---|---|
| `GET` | `/api/plugins` | Список всех обнаруженных плагинов и их статус | Любой админ |
| `GET` | `/api/plugins/{plugin_id}` | Получить подробную информацию о конкретном плагине | Любой админ |
| `POST` | `/api/plugins/{plugin_id}/toggle` | Включить (`{"enabled": true}`) или выключить (`{"enabled": false}`) плагин | Только Sudo |
| `GET` | `/api/plugins/{plugin_id}/config` | Получить содержимое `config.json` плагина | Только Sudo |
| `PUT` | `/api/plugins/{plugin_id}/config` | Обновить и сохранить `config.json` плагина | Только Sudo |
| `POST` | `/api/plugins/reload` | Горячая перезагрузка всех плагинов с диска без рестарта сервера | Только Sudo |

---

## 🎨 5. Страница плагинов в панели Marzeta (`#/plugins`)

Раздел плагинов растянут на всю ширину рабочей области:

* **Левая колонка**:
  - Быстрый поиск плагинов по названию, ID, описанию и автору.
  - Список установленных плагинов с бейджами статуса (`Active` / `Disabled`), версий и метки `API`.
* **Правая колонка (Вся остальная ширина)**:
  - Карточка выбранного плагина: название, статус, версия, автор, переключатель активности.
  - **Интерактивная форма параметров**: поля ввода и свитчи в дизайн-системе Marzeta.
  - **Raw JSON Editor**: вкладка для прямого редактирования JSON.
  - Кнопка **Save Settings** для сохранения параметров.
  - Блок **API Integration** с кнопкой **Test API Call** для мгновенной проверки работоспособности роутов.

---

## 🔄 Горячая перезагрузка (Hot Reload)

После добавления или изменения файлов плагина:
1. Перейдите в раздел **Plugins** в панели Marzeta.
2. Нажмите кнопку 🔄 (**Reload Plugins**) в правом верхнем углу.
3. Новые роуты и конфигурации подключаются мгновенно без рестарта сервера!
