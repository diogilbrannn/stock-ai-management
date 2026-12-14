const express = require('express');
const cors = require('cors');
const config = require('./config');
const { createStore } = require('./data/store');
const authService = require('./services/authService');
const { createAuthMiddleware } = require('./middleware/authMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const { createAuthRoutes } = require('./routes/authRoutes');
const { createSupplierRoutes } = require('./routes/supplierRoutes');
const { createProductRoutes } = require('./routes/productRoutes');
const { createTransactionRoutes } = require('./routes/transactionRoutes');
const { createDashboardRoutes } = require('./routes/dashboardRoutes');
const { AppError } = require('./utils/errors');

function createApp(options = {}) {
  const getNow = options.getNow || (() => new Date());
  const store = options.store || createStore(getNow());
  const app = express();

  app.disable('x-powered-by');

  const allowedOrigins = options.corsOrigins || config.corsOrigins;
  const corsOptions = {
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, 'Origin tidak diizinkan oleh kebijakan CORS.'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(express.json({ limit: config.jsonBodyLimit }));

  const healthHandler = (_req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        service: 'Stock AI Management API',
        protocol: 'HTTP/1.1',
        storage: 'in-memory',
        uptime_seconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString()
      }
    });
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  const authMiddleware = createAuthMiddleware(store, authService);

  app.use('/api/auth', createAuthRoutes(store, authMiddleware));
  app.use('/api/suppliers', createSupplierRoutes(store, authMiddleware));
  app.use('/api/products', createProductRoutes(store, authMiddleware, getNow));
  app.use('/api/transactions', createTransactionRoutes(store, authMiddleware, getNow));
  app.use('/api', createDashboardRoutes(store, authMiddleware, getNow));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, store };
}

module.exports = { createApp };
