# LocalFix — Local Service Marketplace

"Trusted local services, right at your doorstep."

A full-stack home-services marketplace (**Electrician**, **Plumber**, **AC Repair**, **RO Repair**, **Carpenter**, **Home Cleaning**, **Appliance Repair**) with three user roles — **Customer**, **Service Worker**, and **Admin** — organized into three clear academic project folders (`CE1`, `CE2`, and `FE`).

---

## Repository Structure

```
localfix/
├── CE1/                 # Continuous Evaluation 1: Original HTML + CSS + Vanilla JS + its standalone Backend API
│   ├── frontend/        # Original semantic HTML pages, CSS themes, and Vanilla JavaScript modules
│   └── backend/         # Standalone Node/Express/MongoDB API serving CE1 frontend & data storage
├── CE2/                 # Continuous Evaluation 2: Complete MVC Backend API (Node.js + Express + MongoDB Atlas)
│   ├── config/          # MongoDB Atlas connection manager (db.js)
│   ├── models/          # Mongoose models (User, Worker, Booking, Complaint, Review, Notification)
│   ├── controllers/     # Controller layer (auth, users, workers, bookings, complaints, reviews, notifications, admin, stats)
│   ├── routes/          # Express route modules mounted under /api/*
│   ├── middleware/      # JWT authentication, role authorization, error handling
│   ├── utils/           # Database seeding & Atlas utilities
│   ├── app.js           # Express application setup
│   └── server.js        # Server entrypoint
├── FE/                  # Frontend: Modern React 19 + Vite + React Router SPA
│   ├── src/             # Components, Context providers, Hooks, Pages, Services, Styles, Utils
│   ├── css/             # Shared LocalFix CSS stylesheets (dark/light themes)
│   ├── vite.config.js   # Vite config & /api development proxy
│   └── package.json     # React & Vite dependencies
├── ARCHITECTURE.md      # Detailed schema, API, and flow design notes
├── render.yaml          # Render deployment configuration (points to CE2/)
└── vercel.json          # Vercel static SPA & API rewrite config (points to FE/dist/)
```

---

## 1. Running `CE1` (Original HTML / CSS / Vanilla JS + API)

`CE1` is completely self-contained and preserves the original multi-page HTML/CSS/Vanilla JS application alongside its required backend API.

```bash
cd CE1/backend
npm install
cp .env.example .env      # Add MONGODB_URI and JWT_SECRET
npm start
```

Open `http://localhost:5000` in your browser to access the original Vanilla JS site and `/pages/*` views.

---

## 2. Running `CE2` (Complete MVC Backend API)

`CE2` contains the complete production MVC Express backend connected to MongoDB Atlas.

```bash
cd CE2
npm install
cp .env.example .env      # Add MONGODB_URI and JWT_SECRET
npm start                 # Starts API on http://localhost:5000 (or npm run dev)
```

Verify health endpoint: `GET http://localhost:5000/api/health`.

---

## 3. Running `FE` (React 19 + Vite Frontend)

`FE` contains the full React SPA (`LandingPage`, `AuthPage`, `WorkerSearchPage`, `WorkerProfilePage`, `BookingPage`, `CustomerDashboardPage`, `WorkerDashboardPage`, and `AdminDashboardPage`).

1. Start the `CE2` backend (`http://localhost:5000`).
2. Start the React Vite dev server:

```bash
cd FE
npm install
cp .env.example .env      # Optional: set VITE_API_BASE_URL (default http://127.0.0.1:5000/api)
npm run dev               # Starts React app on http://localhost:5173
```

Build the production bundle:

```bash
cd FE
npm run build             # Outputs production bundle to FE/dist/
```

---

## Security & Environment Configuration

- Never commit `.env` files, database passwords, or JWT secrets.
- Configure variables via `.env` locally (using `.env.example` templates in `CE1/backend/`, `CE2/`, and `FE/`) or via your hosting platform's environment settings.

---

## Repository Classification Overview

- **Application Projects:** `CE1/`, `CE2/`, `FE/`, `index.html`
- **Documentation:** `README.md`, `ARCHITECTURE.md`
- **Configuration & Deployment:** `.gitignore`, `render.yaml`, `vercel.json`
