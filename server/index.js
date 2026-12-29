import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { getDb } from './db.js';
import { getAiModeInfo } from './services/aiService.js';
import productsRouter from './routes/products.js';
import aiRouter from './routes/ai.js';
import analyticsRouter from './routes/analytics.js';
import notificationsRouter from './routes/notifications.js';
import settingsRouter from './routes/settings.js';
import shoppingRouter from './routes/shopping.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);

// Initialize persistent SQLite DB & demo seed on startup
getDb();

// Security headers (lightweight, zero extra dependency)
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const allowedOrigin = process.env.ALLOWED_ORIGIN;
app.use(
  cors({
    origin: allowedOrigin
      ? allowedOrigin.split(',').map((o) => o.trim())
      : ['http://localhost:5173', 'http://127.0.0.1:5173', `http://localhost:${PORT}`],
    credentials: true,
  })
);

app.use(express.json({ limit: '5mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'ExpiryEye API',
    timestamp: new Date().toISOString(),
    aiMode: getAiModeInfo(),
  });
});

// API Routes
app.use('/api/products', productsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/shopping', shoppingRouter);

// API 404 handler
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API route not found' });
});

// Serve built frontend in production (or when dist/ exists)
const distDir = path.resolve(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

// Global error handler (never leaks stack traces in prod)
app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: status === 413 ? 'Uploaded payload is too large.' : err.message || 'Internal server error',
  });
});

app.listen(PORT, () => {
  const mode = getAiModeInfo();
  console.log(`ExpiryEye API listening on http://localhost:${PORT} (AI mode: ${mode.provider})`);
});
