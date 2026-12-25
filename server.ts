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
app.use(
  (
    err: SyntaxError & { status?: number; body?: unknown },
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err && err.status === 400 && 'body' in err) {
      res.status(400).json({ ok: false, error: 'invalid_json' });
      return;
    }
    next(err);
  }
);

// Ephemeral in-memory session tokens for server-verified env ADMIN_PIN checks
const activeSessions = new Map<string, number>();
const SESSION_TTL_MS = 1000 * 60 * 60 * 4; // 4 hours

// Simple IP rate limiting for PIN attempts (prevents brute forcing 4-digit PINs)
const attemptTracker = new Map<string, { count: number; lockedUntil: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_DURATION_MS = 1000 * 60 * 10; // 10 minutes

const DATA_DIR = path.resolve(process.cwd(), '.data');
const PIN_STORE_PATH = path.resolve(DATA_DIR, 'admin-pin.json');

interface StoredPinRecord {
  salt: string;
  hash: string;
  createdAt: string;
}

function getEnvPin(): string | null {
  const raw = process.env.ADMIN_PIN?.trim();
  if (!raw || !/^\d{4}$/.test(raw)) return null;
  return raw;
}

function readStoredPin(): StoredPinRecord | null {
  try {
    if (!PIN_STORE_PATH.startsWith(DATA_DIR + path.sep)) return null;
    if (!fs.existsSync(PIN_STORE_PATH)) return null;
    const raw = fs.readFileSync(PIN_STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredPinRecord>;
    if (
      typeof parsed.salt === 'string' &&
      parsed.salt.length >= 16 &&
      typeof parsed.hash === 'string' &&
      parsed.hash.length >= 64
    ) {
      return {
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : '',
      };
    }
    return null;
  } catch {
    return null;
  }
}

function deriveScryptHex(pin: string, saltHex: string): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(pin, Buffer.from(saltHex, 'hex'), 64, (err, derived) => {
      if (err) reject(err);
      else resolve(derived.toString('hex'));
    });
  });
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

function extractValidSessionToken(req: express.Request): string | null {
  pruneExpiredSessions();
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const expiresAt = activeSessions.get(token);
  if (!expiresAt || expiresAt <= Date.now()) return null;
  return token;
}

function createSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

app.get('/api/admin/pin-status', (_req, res) => {
  const envConfigured = Boolean(getEnvPin());
  const storedConfigured = Boolean(readStoredPin());
  const mode = envConfigured
    ? 'env_pin'
    : storedConfigured
      ? 'claimed_pin'
      : 'setup_required';
  res.json({
    mode,
    envPinConfigured: envConfigured,
    pinConfigured: envConfigured || storedConfigured,
  });
});

// One-time atomic first-run PIN setup (locks permanently once claimed or if ADMIN_PIN env is set)
app.post('/api/admin/pin-setup', async (req, res) => {
  pruneExpiredSessions();
  if (getEnvPin()) {
    res.status(409).json({ ok: false, error: 'env_pin_active' });
    return;
  }
  if (readStoredPin()) {
    res.status(409).json({ ok: false, error: 'already_claimed' });
    return;
  }

  const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';
  if (!/^\d{4}$/.test(pin)) {
    res.status(400).json({ ok: false, error: 'invalid_format' });
    return;
  }

  try {
    if (!PIN_STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      res.status(500).json({ ok: false, error: 'storage_error' });
      return;
    }
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await deriveScryptHex(pin, salt);
    const payload = JSON.stringify({
      salt,
      hash,
      createdAt: new Date().toISOString(),
    });
    // Exclusive atomic write prevents race conditions during first claim
    const fd = fs.openSync(PIN_STORE_PATH, 'wx', 0o600);
    try {
      fs.writeFileSync(fd, payload, 'utf8');
    } finally {
      fs.closeSync(fd);
    }
    const token = createSessionToken();
    res.status(201).json({ ok: true, mode: 'claimed_pin', token });
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === 'EEXIST') {
      res.status(409).json({ ok: false, error: 'already_claimed' });
      return;
    }
    res.status(500).json({ ok: false, error: 'setup_failed' });
  }
});

app.post('/api/admin/pin-verify', async (req, res) => {
  pruneExpiredSessions();
  const envPin = getEnvPin();
  const storedPin = envPin ? null : readStoredPin();

  if (!envPin && !storedPin) {
    res.status(409).json({ mode: 'setup_required', verified: false });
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

  let matched = false;
  if (envPin) {
    matched = constantTimeMatch(pin, envPin);
  } else if (storedPin) {
    const computedHex = await deriveScryptHex(pin, storedPin.salt);
    matched = constantTimeMatch(computedHex, storedPin.hash);
  }

  if (matched) {
    attemptTracker.delete(clientKey);
    const token = createSessionToken();
    res.json({ mode: envPin ? 'env_pin' : 'claimed_pin', verified: true, token });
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

app.post('/api/admin/pin-change', async (req, res) => {
  const token = extractValidSessionToken(req);
  if (!token) {
    res.status(401).json({ ok: false, error: 'unauthorized' });
    return;
  }
  if (getEnvPin()) {
    res.status(409).json({ ok: false, error: 'env_pin_active' });
    return;
  }

  const newPin = typeof req.body?.newPin === 'string' ? req.body.newPin.trim() : '';
  if (!/^\d{4}$/.test(newPin)) {
    res.status(400).json({ ok: false, error: 'invalid_format' });
    return;
  }

  try {
    if (!PIN_STORE_PATH.startsWith(DATA_DIR + path.sep)) {
      res.status(500).json({ ok: false, error: 'storage_error' });
      return;
    }
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = await deriveScryptHex(newPin, salt);
    const tmpPath = path.resolve(DATA_DIR, `admin-pin.${crypto.randomBytes(6).toString('hex')}.tmp`);
    if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
      res.status(500).json({ ok: false, error: 'storage_error' });
      return;
    }
    fs.writeFileSync(
      tmpPath,
      JSON.stringify({ salt, hash, createdAt: new Date().toISOString() }),
      { encoding: 'utf8', mode: 0o600 }
    );
    fs.renameSync(tmpPath, PIN_STORE_PATH);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false, error: 'save_failed' });
  }
});

app.get('/api/admin/session', (req, res) => {
  res.json({ valid: Boolean(extractValidSessionToken(req)) });
});

app.post('/api/admin/logout', (req, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    activeSessions.delete(token);
  }
  res.json({ ok: true });
});

// Ensure unknown API routes always return JSON instead of SPA HTML
app.use('/api', (_req, res) => {
  res.status(404).json({ ok: false, error: 'not_found' });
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
