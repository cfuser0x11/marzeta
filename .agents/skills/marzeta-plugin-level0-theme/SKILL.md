---
name: marzeta-plugin-level0-theme
description: >
  Deep-dive guide for building Level 0 (Theme) Marzeta plugins. Covers dashboard CSS
  variable overrides (theme.css), subscription landing page themes (sub_themes),
  auto-rollback behavior, asset restrictions, and Level 0 security boundaries.
---

# Marzeta Plugin Level 0 — Theme (Visual & Styling)

Use this sub-skill when building a **Level 0 (`"type": "theme"`, `"level": 0`)** plugin.
Level 0 plugins are strictly declarative visual packages with **zero backend code execution**.

---

## 1. Capability Boundaries (Enforced by `PluginManager`)

- **Allowed**:
  - `theme.css` (or `style.css` / `styles.css`, or custom filename via `manifest.theme_css` / `manifest.css`)
  - `sub_themes` declaration for subscription landing pages
  - `icon` (`icon.svg`, `icon.png`, `icon.jpg`, `icon.jpeg`, `icon.webp`, `logo.*`)
  - `README.md` / `docs.md` for documentation tab
- **Prohibited / Ignored at Level 0**:
  - `api/router.py` or `api.py` (skipped with warning: `level=0 (theme) prohibits backend execution`)
  - `jobs.py` / `tasks.py` (skipped)
  - `config.json`, `settings`, `ui/` (ignored because `level < 1`)

If the theme needs user-configurable color pickers, logo uploads, or a settings form in the dashboard, it **must** be promoted to **Level 1 (`module`)** (see `marzeta-plugin-level1-module`).

---

## 2. Manifest Template (`manifest.json`)

```json
{
  "id": "midnight_theme",
  "name": "Midnight Theme",
  "version": "1.0.0",
  "level": 0,
  "type": "theme",
  "description": "Dark obsidian dashboard theme and matching subscription page.",
  "author": "Marzeta",
  "enabled": true,
  "icon": "icon.png",
  "theme_css": "theme.css",
  "sub_themes": [
    { "id": "midnight_sub", "name": "Midnight Landing" }
  ]
}
```

---

## 3. Dashboard Theme (`theme.css`)

Served publicly at `GET /api/plugins/<plugin_id>/theme.css`.

### Mutual Exclusivity Rule
`PluginManager.toggle_plugin()` enforces that **only one dashboard theme (`theme_css`) plugin can be active at a time**. Enabling a Level 0 theme automatically disables any other currently enabled plugin that defines `theme_css`.

### Chakra UI Variable Overrides
Target both light and dark selectors so the theme remains consistent regardless of user toggle:

```css
[data-theme="light"], .chakra-ui-light {
  --chakra-colors-chakra-body-bg: #f8fafc !important;
  --chakra-colors-chakra-body-text: #0f172a !important;
  --chakra-colors-primary-500: #2563eb !important;
}

[data-theme="dark"], .chakra-ui-dark {
  --chakra-colors-chakra-body-bg: #0b0f19 !important;
  --chakra-colors-chakra-body-text: #e2e8f0 !important;
  --chakra-colors-primary-500: #38bdf8 !important;
}
```

### CSS Quality Rules
- Align colors, radii, and typography with `DESIGN_SYSTEM.md`.
- Prefer overriding `--chakra-colors-*` tokens over fragile deep DOM class selectors.
- Do not embed large base64 images inside `theme.css`; keep assets lean or reference `/api/plugins/<id>/assets/...` (Level 1+ upload).

---

## 4. Subscription Landing Page Themes (`sub_themes`)

Declare one or more entries in `manifest.json`:
```json
"sub_themes": [
  { "id": "midnight_sub", "name": "Midnight Landing" }
]
```
- The corresponding Jinja2 template lives at `app/templates/subscription/<theme_id>.html`.
- `PluginManager.is_sub_theme_enabled(theme_id)` checks whether an enabled plugin provides that `sub_themes` ID.
- **Auto-Rollback**: If a plugin providing the active `page_theme` is disabled, Marzeta automatically rolls `page_theme` back to `"classic"`.

---

## 5. Verification Checklist

1. `manifest.json` has `"level": 0` and `"type": "theme"`.
2. No `api/` directory or `jobs.py` exists inside the plugin folder.
3. `GET /api/plugins/<id>/theme.css` returns `200 OK` with `text/css`.
4. Enabling/disabling the plugin cleanly switches active dashboard themes without console errors.
