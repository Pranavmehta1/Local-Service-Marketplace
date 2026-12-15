const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const workerRoutes = require('./routes/workerRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const complaintRoutes = require('./routes/complaintRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes = require('./routes/adminRoutes');
const statsRoutes = require('./routes/statsRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Health & Core API Endpoints (MVC Routes)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'LocalFix CE2 MVC Backend API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/workers', workerRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/platform', statsRoutes);
app.use('/api/stats', statsRoutes);

// Optional integrated frontend serving (when sibling FE/dist is deployed together on Render)
const configuredDist = process.env.FE_DIST_PATH
  ? path.resolve(process.env.FE_DIST_PATH)
  : path.resolve(__dirname, '../FE/dist');

if (fs.existsSync(path.join(configuredDist, 'index.html'))) {
  app.use(
    express.static(configuredDist, {
      setHeaders(res, filePath) {
        if (filePath.endsWith('index.html')) {
          res.setHeader('Cache-Control', 'no-store, must-revalidate');
        }
      },
    })
  );

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    const direct = path.join(configuredDist, req.path);
    if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return res.sendFile(direct);
    res.setHeader('Cache-Control', 'no-store, must-revalidate');
    res.sendFile(path.join(configuredDist, 'index.html'));
  });
} else {
  app.get('/', (req, res) => {
    res.json({
      success: true,
      service: 'LocalFix CE2 MVC Backend API',
      health: '/api/health',
    });
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
