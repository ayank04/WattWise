# WattWise Phase C — Dark Mode Architecture & Layout Reliability Audit

**Date:** 2026-12-11  
**Scope:** Root-cause resolution of the permanently dark sidebar, single source of truth theme architecture (`ThemeContext` + `index.html` + CSS tokens), shared UI component dark-theme consistency, ECharts/3D scene theme synchronization, and responsive layout verification.

---

## 1. Root Cause of the Permanently Dark Sidebar

Inspection of `src/components/layout/AppShell.tsx` and `src/index.css` revealed two compounding architectural defects:

1. **Unconditional Dark Navy Background & Text in `AppShell.tsx`:**
   - Both the desktop floating `<aside>` and the mobile drawer `<aside>` in `src/components/layout/AppShell.tsx` applied `bg-[#17263D] dark:bg-[#070e1a] text-slate-100`.
   - Every element inside `renderSidebarBody` (brand subtitle, campus identity box, section headings, navigation items, collapse button, presentation trigger, and footer tagline) used hardcoded dark-surface colors (`text-white`, `text-slate-300`, `text-slate-400`, `bg-slate-900/55`, `border-slate-700/60`, `hover:bg-slate-800/80`).
   - Consequently, selecting **Light mode** (`html` without `.dark`) removed `.dark` from the root element, leaving the sidebar dark navy (`#17263D`) with light text.
2. **Unmapped Phase B Arbitrary Hex Utilities in `src/index.css`:**
   - `src/index.css` previously mapped Tailwind slate utility classes (`bg-white`, `bg-slate-50`, `border-slate-200`, `text-slate-900`) under `html.dark`, but did **not** map the Phase B arbitrary hex classes (`text-[#17263D]`, `bg-[#F5F7F8]`, `bg-[#F8FAFB]`, `border-[#E4E9ED]`, `border-[#CFD7DE]`, `text-[#087F78]`, `text-[#159B77]`, `text-[#C23B3B]`, and semantic opacity variants like `bg-sky-50/80`, `bg-emerald-50/80`, `bg-amber-50/90`) or native `<select class="bg-transparent"> / <option>` dropdown popups.
   - As a result, Light-mode hex classes bled bright surfaces or dark navy ink (`#17263D`) into Dark mode views.

---

## 2. Central Theme Architecture (Single Source of Truth)

| Layer | Responsibility | Implementation Details |
| :--- | :--- | :--- |
| **Pre-render Boot** (`index.html`) | Zero-FOUC initial class application | Inline script reads `localStorage.getItem('wattwise_theme_v1')`; respects OS `(prefers-color-scheme: dark)` only when no saved preference exists (`!== 'light'` and `!== 'dark'`), toggling `html.dark` synchronously before React mounts |
| **State Provider** (`src/store/ThemeContext.tsx`) | Single React theme source of truth | Manages `'light' \| 'dark'` state via `resolveInitialTheme()`, syncs `document.documentElement.classList` (`dark`) and `data-theme`, writes `wattwise_theme_v1` to `localStorage`, and listens to cross-tab `storage` events |
| **Design Tokens** (`src/index.css`) | Unified `:root` & `html.dark` CSS variables | Defines `--ww-bg`, `--ww-surface`, `--ww-surface-elevated`, `--ww-surface-muted`, `--ww-border`, `--ww-border-strong`, `--ww-text-primary`, `--ww-text-secondary`, `--ww-text-muted`, `--ww-accent`, and dedicated theme-following sidebar tokens (`--ww-sidebar-bg`, `--ww-sidebar-surface`, `--ww-sidebar-border`, `--ww-sidebar-text`, `--ww-sidebar-text-muted`, `--ww-sidebar-hover`, `--ww-sidebar-active-bg`, `--ww-sidebar-active-text`) |

---

## 3. Files Modified in Phase C

1. **`src/store/ThemeContext.tsx`**: Synced `document.documentElement.dataset.theme` alongside `.dark` class toggling and added cross-tab `storage` event synchronization.
2. **`src/index.css`**:
   - Added complete Light (`#FFFFFF` / `#F5F7F8` / `#E4E9ED` / `#17263D` / `#087F78`) and Dark (`#0F172A` / `#162033` / `#25324A` / `#F1F5F9` / `#0D9488`) sidebar tokens.
   - Mapped all Phase B hex classes (`#F5F7F8`, `#F8FAFB`, `#E4E9ED`, `#CFD7DE`, `#17263D`, `#087F78`, `#159B77`, `#C23B3B`, translucent fills) and semantic badge opacity variants under `html.dark`.
   - Added dark styling for `select.bg-transparent` and native `<option>` elements.
3. **`src/components/layout/AppShell.tsx`**:
   - Replaced hardcoded dark navy classes on both desktop floating `<aside>` and mobile drawer `<aside>` with CSS variable tokens (`bg-[var(--ww-sidebar-bg)]`, `text-[var(--ww-sidebar-text)]`, `border-[var(--ww-sidebar-border)]`, etc.).
   - Styled active, inactive, child, collapsed-tooltip, presentation button, and collapse button states cleanly across Light and Dark modes.
   - Added dark unread notification background (`dark:bg-sky-950/35`).
4. **`src/components/common/EChartsWrapper.tsx`**:
   - Extended `applyDarkThemeColors` to theme `markArea` labels and dark `#0B1E36`/`#17263D` `markPoint` markers (`#0d9488`) without calling `dispose()` on theme toggles.
5. **`src/pages/CampusOverviewPage.tsx`**:
   - Updated `BuildingThumbnail` SVGs to use CSS variables (`var(--ww-surface)`, `var(--ww-text-primary)`, `var(--ww-accent)`, `var(--ww-accent-secondary)`) instead of hardcoded `#FFFFFF`/`#17263D`.
6. **`src/components/campus3d/CampusFallback2D.tsx` & `src/pages/CampusExplorerPage.tsx`**:
   - Connected `CampusFallback2D` to `useTheme().isDark` and switched the 2D schematic SVGs to theme-aware CSS variables.
7. **`src/components/campus3d/Campus3DViewer.tsx`**:
   - Updated fullscreen wrapper background from `bg-slate-100` to `bg-[var(--ww-bg)]`.

---

## 4. Verification Results (Run Post-Final Edit)

| Check | Outcome | Observed Result |
| :--- | :--- | :--- |
| **`npm run typecheck`** | Passed | `tsc --noEmit` exited with code `0` (`0` TypeScript errors) |
| **`npm run build`** | Passed | `vite build` transformed `3433` modules in `15.73s`, exit code `0` |
| **`qa_audit.ts`** | **21 / 21 Passed** | Five exact buildings, 20 circuits, 13,440 readings (`campusTotal=16485.9`), all 6 anomaly categories (`total=13`), deduplication, `UNKNOWN` occupancy, `1.8 kW / 0.3 kW / 4h -> 6 kWh` & `7.2 − 1.2 = 6 kWh` (`₹48`, `4.05 kg`), Action→M&V→Passport→Ledger flow, RBAC, CSV/XLSX parsers, and all 15 wired routes passed |
| **Live Browser Inspection (`chrome_devtools`)** | **Not Run (Blocked)** | Checked `C:\Users\ayank\AppData\Local\Google\Chrome\User Data\DevToolsActivePort` (`Test-Path` returned `False`); Chrome remote debugging is not active on this host, so automated live DOM/pixel inspection across Light/Dark themes and `1366×768` / `1280×720` / mobile viewports remains pending Chrome connection |

---

## 5. Remaining Limitations

- Live visual/computed-style confirmation in Chrome across all 15 routes, expanded/collapsed sidebar states, ECharts tooltips, native `<option>` menus, and narrow/mobile widths has not been run via automation due to `DevToolsActivePort` absence (`ENOENT`). Once Chrome is launched with remote debugging (`chrome://inspect/#remote-debugging`), live theme-toggle and layout verification can be executed directly against `http://localhost:5173/`.
