# CE2 — LocalFix Backend Project (MVC Architecture)

Complete Express.js + MongoDB Atlas backend organized following standard **Model–View/Route–Controller (MVC)** architecture.

## Directory Structure

```
CE2/
├── config/          # Database connection setup (db.js)
├── models/          # Mongoose schemas (User, Worker, Booking, Complaint, Review, Notification)
├── controllers/     # Business logic for auth, users, workers, bookings, complaints, reviews, notifications, admin, stats
├── routes/          # Express route definitions mounted at /api/*
├── middleware/      # JWT authentication, role-based access guards, error handlers
├── utils/           # Seed & database maintenance scripts
├── app.js           # Express application setup & middleware/routes wiring
├── server.js        # Server entrypoint (connects MongoDB & starts HTTP server)
├── package.json
└── .env.example
```

## Setup & Run Locally

```bash
cd CE2
npm install
cp .env.example .env   # Configure MONGODB_URI and JWT_SECRET
npm start              # Or: npm run dev
```

API runs by default on `http://localhost:5000` with health check at `/api/health`.
