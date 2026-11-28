# GeoGuard Frontend

React 18 + Vite + React Router + Leaflet (react-leaflet). Plain CSS, responsive, no UI kit.

```
src/
├── api/          # client.js (fetch wrapper, errors) + per-resource API modules
├── context/      # ToastContext, AlertsContext (live feed + WebSocket status)
├── hooks/        # useAsync (loading/error/data), useAlertSocket (auto-reconnect)
├── components/   # Layout, FleetMap, AlertFeed, ui primitives
├── pages/        # Dashboard, Geofences, Vehicles, AlertRules, History
├── utils/        # formatting, categories
└── styles/
```

```bash
cp .env.example .env   # VITE_API_URL=http://localhost:8080
npm install
npm run dev
```
