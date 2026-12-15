# CE1 — LocalFix Continuous Evaluation 1 (Original Vanilla JS + API)

This folder preserves the **original LocalFix project** built with semantic **HTML5**, **CSS3**, and **Vanilla JavaScript** along with an independent Express + MongoDB backend API for persistent data storage.

## Directory Structure

```
CE1/
├── frontend/
│   ├── index.html          # Original landing page
│   ├── pages/              # Multi-page HTML views (auth, worker-search, worker-profile, booking, dashboards)
│   ├── css/                # Original stylesheets (style.css, landing.css, dashboard.css)
│   └── js/                 # Vanilla JS modules (api.js, auth.js, i18n.js, maps.js, storage.js, etc.)
└── backend/
    ├── config/
    ├── controllers/
    ├── middleware/
    ├── models/
    ├── routes/
    ├── utils/
    ├── server.js           # Serves CE1 frontend & REST APIs on http://localhost:5000
    ├── package.json
    └── .env.example
```

## Setup & Run Independently

```bash
cd CE1/backend
npm install
cp .env.example .env   # Set MONGODB_URI and JWT_SECRET
npm start
```

Then open `http://localhost:5000` in your browser.
