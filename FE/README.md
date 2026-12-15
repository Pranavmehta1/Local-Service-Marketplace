# FE — LocalFix React Frontend Project

Modern **React 19 + Vite + React Router** Single Page Application (SPA) for LocalFix.

## Directory Structure

```
FE/
├── index.html          # Vite HTML entrypoint
├── vite.config.js      # Vite build & /api dev proxy config
├── package.json        # React, React Router & Vite dependencies
├── css/                # Theme stylesheets (style.css, landing.css, dashboard.css)
└── src/
    ├── App.jsx         # React Router routes & legacy URL redirects
    ├── main.jsx        # Provider tree & style entrypoint
    ├── components/     # Navbar, CoreServicesSection, DashboardSidebar, LeafletMap, etc.
    ├── context/        # AuthContext, ThemeContext, I18nContext, ToastContext
    ├── hooks/          # Custom hooks (useDashboardTab)
    ├── pages/          # Landing, Auth, WorkerSearch, WorkerProfile, Booking & Dashboards
    ├── services/       # API client (api.js) & local fallback helper
    ├── styles/         # React theme & autofill enhancements
    └── utils/          # Constants, EN/HI i18n dictionary, normalizers
```

## Setup & Run Locally

1. Start the `CE2` backend (`http://localhost:5000`).
2. Start the `FE` Vite dev server:

```bash
cd FE
npm install
cp .env.example .env   # Optional: customize VITE_API_BASE_URL
npm run dev
```

Open `http://localhost:5173`. Run `npm run build` to compile the production bundle into `FE/dist/`.
