const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.resolve(__dirname, '.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const fs = require('fs');
const env = require('./src/config/env');
const AIService = require('./src/services/AIService');
const db = require('./src/db/db');
const { seedInitialData } = require('./src/db/seedInitialData');
const errorHandler = require('./src/middleware/errorHandler');
const NotFoundError = require('./src/errors/NotFoundError');

const authRoutes = require('./src/routes/authRoutes');
const resumeRoutes = require('./src/routes/resumeRoutes');
const analysisRoutes = require('./src/routes/analysisRoutes');
const jobRoutes = require('./src/routes/jobRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const adminRoutes = require('./src/routes/adminRoutes');

const clientBuildDir = path.resolve(__dirname, '../client/dist');
const clientIndexPath = path.join(clientBuildDir, 'index.html');

function createApp() {
  const app = express();
  const allowedOrigins = new Set([env.CLIENT_URL, ...env.CORS_ORIGINS].filter(Boolean));
  if (env.NODE_ENV !== 'production') {
    allowedOrigins.add('http://localhost:5173');
    allowedOrigins.add('http://127.0.0.1:5173');
  }

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin is not allowed by CORS'));
    },
    credentials: true
  }));
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req, res) => {
    const aiProviders = AIService.getProviderStatus();
    res.json({
      success: true,
      service: 'ResumeIQ API',
      dbMode: db.mode || 'initializing',
      aiConfigured: aiProviders.configured,
      aiProviders: { groq: aiProviders.groq, google: aiProviders.google }
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/resumes', resumeRoutes);
  app.use('/api/analyses', analysisRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  if (env.NODE_ENV === 'production' && fs.existsSync(clientIndexPath)) {
    app.use(express.static(clientBuildDir));
    app.get('*', (req, res, next) => {
      if (req.path === '/api' || req.path.startsWith('/api/')) return next();
      res.setHeader('Cache-Control', 'no-cache');
      return res.sendFile(clientIndexPath, (err) => {
        if (err) next(err);
      });
    });
  }

  app.use((_req, _res, next) => {
    next(new NotFoundError('API endpoint not found.'));
  });

  app.use(errorHandler);
  return app;
}

function validateProductionConfig() {
  const missing = [];
  if (!env.DB_HOST || !env.DB_USER || !env.DB_PASSWORD || !env.DB_NAME) missing.push('DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME');
  if (!env.JWT_SECRET || env.JWT_SECRET.length < 32) missing.push('a JWT_SECRET with at least 32 characters');
  if (!env.CLIENT_URL) missing.push('CLIENT_URL');
  if (!process.env.UPLOAD_DIR) missing.push('UPLOAD_DIR mounted on persistent storage');
  if (!fs.existsSync(clientIndexPath)) missing.push('the built client (client/dist/index.html)');
  if (!fs.existsSync(path.resolve(__dirname, '../database/schema.sql'))) missing.push('database/schema.sql');

  if (missing.length) {
    throw new Error(`Missing production requirements: ${missing.join('; ')}.`);
  }

  try {
    new URL(env.CLIENT_URL);
  } catch (_) {
    throw new Error('CLIENT_URL must be an absolute URL.');
  }
}

async function startServer() {
  if (env.NODE_ENV === 'production') validateProductionConfig();
  await fs.promises.mkdir(env.UPLOAD_DIR, { recursive: true });
  await seedInitialData();
  const app = createApp();
  const server = app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[Server] ResumeIQ listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  const shutdown = (signal) => {
    console.log(`[Server] ${signal} received; shutting down.`);
    const timeout = setTimeout(() => {
      console.error('[Server] Shutdown timed out.');
      process.exit(1);
    }, 10000);
    timeout.unref();
    server.close(async () => {
      clearTimeout(timeout);
      try {
        await db.close();
        process.exit(0);
      } catch (err) {
        console.error('[Server] Failed to close database cleanly:', err.message);
        process.exit(1);
      }
    });
  };
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  process.once('SIGINT', () => shutdown('SIGINT'));

  return { app, server };
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[Fatal] Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = { createApp, startServer };
