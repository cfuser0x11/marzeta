# Marzeta Design System Specification

> Complete design system specification for **Marzeta**, reverse-engineered and extracted directly from the active frontend codebase ([chakra.config.ts](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/chakra.config.ts), [index.scss](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/src/index.scss), [UserSettings.tsx](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/src/constants/UserSettings.tsx), and client templates in [app/templates/subscription/index.html](file:///c:/Users/steep/Desktop/marzeta/app/templates/subscription/index.html)).

---

## 1. UI Architecture & Tech Stack

Marzeta exposes two distinct frontend surfaces:

1. **Admin Dashboard (`app/dashboard`)**:
   - **Core**: React 18, TypeScript, Vite, Chakra UI (`@chakra-ui/react`), Emotion, SCSS.
   - **Icons**: `@heroicons/react/24/outline` (primary sizing: 16px (`w-4 h-4`) or 20px (`w-5 h-5`), `strokeWidth: 2px`).
   - **Internationalization (i18n)**: `react-i18next` with bidirectional LTR/RTL support (English, Persian, Russian, Simplified Chinese).
   - **Color Modes**: Full Chakra UI light (`_light`) and dark (`_dark`) theme support toggled via `useColorMode()`.

2. **Client Subscription Portal (`app/templates/subscription`)**:
   - **Core**: Server-rendered FastAPI / Jinja2 template (`index.html`) with vanilla CSS.
   - **QR Engine**: Client-side `qrcode.min.js`.
   - **Target**: Zero bundle overhead, instant load across restricted mobile networks.

---

## 2. Color Palette & Design Tokens

### 2.1. Brand Primary Scale (`primary`)
Defined in [chakra.config.ts](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/chakra.config.ts). Marzeta's signature ultramarine blue:

| Token | Hex | UI Role & Usage |
|---|---|---|
| `primary.50` | `#9cb7f2` | Badge backgrounds, subtle tint highlights |
| `primary.100` | `#88a9ef` | Secondary active states, soft borders |
| `primary.200` | `#749aec` | Input focus outline (`shadows.outline: 0 0 0 2px`), active date range in dark mode |
| `primary.300` | `#618ce9` | Datepicker hover state in light mode |
| `primary.400` | `#4d7de7` | Layered icon backplate in [Statistics.tsx](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/src/components/Statistics.tsx), calendar range selection |
| `primary.500` | `#396fe4` | **Core Brand Accent** (primary buttons, active tabs, datepicker selected date) |
| `primary.600` | `#3364cd` | Button hover state |
| `primary.700` | `#2e59b6` | Button active / pressed state |
| `primary.800` | `#284ea0` | High-contrast dark accents |
| `primary.900` | `#224389` | Dark text links and deep contrast elements |

### 2.2. Neutrals & Structural Tokens
- `light-border`: `#d2d2d4` (table borders, divider lines, and card outlines in light mode).
- `gray.750`: `#222C3B` (table header background, card surfaces, and row hover background in dark mode).
- `gray.600`: Input and table cell borders in dark mode.
- Light Card / Table Header BG: `#F9FAFB`.

### 2.3. Semantic Status Mapping
Configured in [UserSettings.tsx](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/src/constants/UserSettings.tsx) and [index.scss](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/src/index.scss):

| User / Node Status | Chakra ColorScheme | Pulse Beacon Color | Icon (Heroicons) | Semantic Meaning |
|---|---|---|---|---|
| `active` / `connected` | `green` | `#66ff99` (`green-pulse-animation`) | `WifiIcon` | Node online / Active client with valid traffic |
| `limited` / `error` | `red` | `#e53e3e` (`red-pulse-animation`) | `ExclamationCircleIcon` | Bandwidth quota exceeded / Node API failure |
| `expired` / `connecting`| `orange` | `#fbd38d` (`orange-pulse-animation`)| `ClockIcon` | Account expiration date reached / Connecting |
| `on_hold` | `purple` | — | `ClockIcon` | Awaiting initial connection |
| `disabled` | `gray` | — | `NoSymbolIcon` | Manually disabled by administrator |

---

## 3. Typography & Text Hierarchy

- **Font Family**:
  ```css
  Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif
  ```
  Loaded via Google Fonts (`weights: 300, 400, 500, 600, 700`).

- **Typographic Scale & Roles**:
  - `FormLabel`: `14px` (`sm`), `font-weight: 500` (`medium`), `margin-bottom: 4px`, `color: gray.300` in dark mode.
  - `FormHelperText`: `12px` (`xs`), muted guidance text.
  - `Alert`: `14px` (`sm`), `border-radius: 6px`.
  - `StatusBadge Text`: `14px` (`0.875rem`) standard / `11.2px` (`0.7rem`) compact, `font-weight: 500`, `letter-spacing: tighter`.
  - Section Headings / Dialog Titles: `16px` (`md`) to `18px` (`lg`), `font-weight: 600`.

---

## 4. Component Implementation Specifications

### 4.1. Data Tables (`Table`)
Defined in [chakra.config.ts](file:///c:/Users/steep/Desktop/marzeta/app/dashboard/chakra.config.ts):
- Layout model: `borderCollapse: separate`, `borderSpacing: 0`.
- Boundary Corner Radii:
  - Header top-left: `th:first-of-type { border-top-left-radius: 8px; }`
  - Header top-right: `th:last-of-type { border-top-right-radius: 8px; }`
  - Footer bottom-left: `td:first-of-type { border-bottom-left-radius: 8px; }`
  - Footer bottom-right: `td:last-of-type { border-bottom-right-radius: 8px; }`
- Header Cells (`th`):
  - Light mode: Background `#F9FAFB`, border `1px solid #d2d2d4`.
  - Dark mode: Background `gray.750` (`#222C3B`), border `1px solid gray.600`.
- Interactive Rows (`tr.interactive`):
  - Cursor: `pointer`.
  - Hover in light mode: `td { background: "gray.200"; }`
  - Hover in dark mode: `td { background: "gray.750"; }`
  - Transition: `all .1s ease-out`.

### 4.2. Form Inputs (`Input`, `Select`)
- Border Radius: `6px`.
- Focus Treatment: `boxShadow: none`, `borderColor: primary.200`, `outlineColor: primary.200`.
- Dark Mode Field: Border `gray.600`, placeholder `gray.500`, disabled text `gray.400` / border `gray.500`.

### 4.3. Metric Cards (`Statistics.tsx`)
- Border Radius: `12px`.
- Outline: `borderWidth: 1px`, `borderColor: light-border` (dark mode: `gray.600`).
- Background: `#F9FAFB` (dark mode: `gray.750`).
- Dual Layer Icon Glow:
  - Outer box: `primary.400` with `opacity: 0.4`, `border-radius: 8px`.
  - Inner box: `primary.400` with `opacity: 0.5`, `border-radius: 5px`.

### 4.4. Status Pulse & Beacon Indicator (`OnlineStatus.tsx`, `index.scss`)
- Geometric Dot: `min-width: 10px`, `min-height: 10px`, `border-radius: 50%`, `box-shadow: 0px 0px 1px 1px #0000001a`.
- Pulse Animation: 3-second infinite keyframe cycle expanding box-shadow from 0px to 10px:
  - Green (`.pulse.green`): `rgba(102, 255, 153, 0.46) -> 0`.
  - Orange (`.pulse.orange`): `rgba(251, 211, 141, 0.52) -> 0`.
  - Red (`.pulse.red`): `rgba(229, 62, 62, 0.55) -> 0`.

### 4.5. Motion & Backdrop Effects
- Backdrop Blur Transition (`.bg-blue-animate`): `backdrop-filter` from 1px to 10px over 200ms ease-in.
- Spin Animation (`.animate-spin`): 360-degree continuous rotation (1s linear infinite).
- Popover Stacking: `.chakra-popover__popper` forced to `z-index: 9999`.

---

## 5. Client Subscription Portal (`app/templates/subscription/index.html`)

A standalone, framework-free client interface:
- **Font Stack**: System sans-serif (`Arial, sans-serif`), padding `20px`.
- **Status Badges**:
  - Active: `#4CAF50` (green).
  - Limited: `#F44336` (red).
  - Expired: `#FF9800` (amber).
  - Disabled: `#9E9E9E` (neutral gray).
- **QR Modal**: Fixed modal centered with `transform: translate(-50%, -50%)`, white surface, `8px` border radius, subtle elevation shadow `0 2px 8px rgba(0, 0, 0, 0.1)`, `z-index: 9999`.
