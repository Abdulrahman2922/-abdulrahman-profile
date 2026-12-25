import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.use(express.json({ limit: '64kb' }));

// Ephemeral in-memory session tokens for server-verified env ADMIN_PIN checks
const activeSessions = new Map<string, number>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

// Simple IP rate limiting for PIN attempts (prevents brute forcing 4-digit PINs)
const attemptTracker = new Map<string, { count: number; lockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 1000 * 60 * 10; // 10 minutes

function getEnvPin(): string | null {
  const raw = process.env.ADMIN_PIN?.trim();
  if (!raw || !/^\d{4}$/.test(raw)) return null;
  return raw;
}

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getClientKey(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [token, expiresAt] of activeSessions.entries()) {
    if (expiresAt <= now) activeSessions.delete(token);
  }
}

app.get('/api/admin/pin-status', (_req, res) => {
  res.json({
    envPinConfigured: Boolean(getEnvPin()),
  });
});

app.post('/api/admin/pin-verify', (req, res) => {
  pruneExpiredSessions();
  const envPin = getEnvPin();
  if (!envPin) {
    res.json({ mode: 'firestore_owner_pin', verified: false });
    return;
  }

  const clientKey = getClientKey(req);
  const now = Date.now();
  const tracker = attemptTracker.get(clientKey);
  if (tracker && tracker.lockedUntil > now) {
    const retryAfterSec = Math.ceil((tracker.lockedUntil - now) / 1000);
    res.status(429).json({
      verified: false,
      error: 'locked',
      retryAfterSec,
    });
    return;
  }

  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!/^\d{4}$/.test(pin)) {
    res.status(400).json({ verified: false, error: 'invalid_format' });
    return;
  }

  if (constantTimeMatch(pin, envPin)) {
    attemptTracker.delete(clientKey);
    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, now + SESSION_TTL_MS);
    res.json({ mode: 'env_pin', verified: true, token });
    return;
  }

  const nextCount = (tracker?.count || 0) + 1;
  if (nextCount >= MAX_ATTEMPTS) {
    attemptTracker.set(clientKey, { count: nextCount, lockedUntil: now + LOCK_DURATION_MS });
    res.status(429).json({
      verified: false,
      error: 'locked',
      retryAfterSec: Math.ceil(LOCK_DURATION_MS / 1000),
    });
    return;
  }

  attemptTracker.set(clientKey, { count: nextCount, lockedUntil: 0 });
  res.status(401).json({
    verified: false,
    error: 'wrong_pin',
    attemptsRemaining: MAX_ATTEMPTS - nextCount,
  });
});

app.get('/api/admin/session', (req, res) => {
  pruneExpiredSessions();
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.json({ valid: false });
    return;
  }
  const token = authHeader.slice(7).trim();
  const expiresAt = activeSessions.get(token);
  res.json({ valid: Boolean(expiresAt && expiresAt > Date.now()) });
});

app.post('/api/admin/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    activeSessions.delete(token);
  }
  res.json({ ok: true });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
