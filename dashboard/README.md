# CamShield — Dashboard (React + Vite)

The institutional analytics console. Consumes the Django API's `/analytics/*`
and `/reports` endpoints, with a live scanner that calls `/scan/*`.

## Stack
React 19 · TypeScript · Vite · Tailwind CSS v4 · React Query · React Router ·
Recharts · Lucide. Light/dark mode, responsive, keyboard-accessible.

## Setup
```bash
npm install
npm run dev            # http://localhost:5173
```
Vite proxies `/api` to Django on `:8000` (see vite.config.ts), so run the
backend too. **If the API is offline the dashboard shows demo data** with a
banner — so it's always presentable for a demo.

## Build
```bash
npm run build          # type-checks then bundles to dist/
npm run preview        # serve the production build
```

## Standout features
- **Command palette** — press ⌘K / Ctrl-K anywhere to navigate or act.
- **AI insights** — plain-language findings derived from live data (rule-based, explainable).
- **Live activity feed** — polls recent scans every 5s with animated arrivals.
- **Cameroon choropleth** — real Natural Earth region geometry, shaded by fraud volume.
- **PDF export** — branded report (jsPDF), lazy-loaded on click.

## Pages
- **Dashboard** — stat cards, scans/threats trend, region heatmap, category
  breakdown, moderation split.
- **Reports** — the moderation queue; analysts verify/reject with one click.
- **Scanner** — paste a URL or SMS, see the live model verdict.
- **Login** — JWT auth against `/api/auth/login`.

## Login
Use a backend account. Analytics pages need an `analyst`, `institution`, or
`admin` role; a plain `user` can still sign in and use the scanner.

## Folder structure
```
src/
├── components/        # shared UI (ui.tsx, StatCard) + layout/
├── features/dashboard # data hooks, charts, mock fallback
├── pages/             # route screens
├── lib/               # api client, auth, theme, types, formatters
├── App.tsx            # routing + providers
└── main.tsx           # entry
```
