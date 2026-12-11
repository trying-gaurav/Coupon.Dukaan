import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { INITIAL_COUPONS, INITIAL_PROFILES, INITIAL_REPORTS } from './server/seedData.ts';
import {
  detectSensitiveData,
  sanitizeCode,
  sanitizeText,
  shouldAutoHideCoupon,
} from './src/lib/safety.ts';
import {
  CATEGORIES,
  Coupon,
  CouponCategory,
  CouponPlatform,
  CouponReport,
  PLATFORMS,
  Profile,
} from './src/types/coupon.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'coupondukaan-db.json');

interface DatabaseState {
  profiles: Profile[];
  coupons: Coupon[];
  votes: Record<string, Record<string, 1 | -1>>; // couponId -> { voterKey: 1 | -1 }
  reports: CouponReport[];
  rateLimits: Record<string, number[]>; // userId -> timestamps
}

function loadDatabase(): DatabaseState {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && Array.isArray(parsed.coupons) && parsed.coupons.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Initializing fresh CouponDukaan database:', err);
  }
  const initial: DatabaseState = {
    profiles: INITIAL_PROFILES,
    coupons: INITIAL_COUPONS,
    votes: {},
    reports: INITIAL_REPORTS,
    rateLimits: {},
  };
  saveDatabase(initial);
  return initial;
}

function saveDatabase(state: DatabaseState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to persist database:', err);
  }
}

let db = loadDatabase();

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'gaurav1012viper@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'dukaan-admin-2026';

function isAdminUser(req: Request): boolean {
  const email = String(req.header('x-user-email') || '').trim().toLowerCase();
  const passcode = String(req.header('x-admin-passcode') || '').trim();
  if (passcode && passcode === ADMIN_PASSCODE) return true;
  if (email && ADMIN_EMAILS.includes(email)) return true;
  const userId = String(req.header('x-user-id') || '').trim();
  const profile = db.profiles.find((p) => p.id === userId);
  return profile?.role === 'admin';
}

function getVoterKey(req: Request): string {
  const userId = String(req.header('x-user-id') || '').trim();
  if (userId) return userId;
  const sessionKey = String(req.header('x-session-id') || '').trim();
  if (sessionKey) return `anon_${sessionKey}`;
  return `ip_${req.ip || 'local'}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Healthcheck
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, count: db.coupons.length });
  });

  // Public runtime config (non-secret values only)
  app.get('/api/config', (_req: Request, res: Response) => {
    res.json({
      upiId: process.env.VITE_UPI_ID || 'coupondukaan@upi',
      upiName: process.env.VITE_UPI_NAME || 'Coupon.Dukaan',
      supabaseConfigured: Boolean(
        process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY,
      ),
    });
  });

  // Auth / Profile upsert (supports Google sign-in flow or Supabase session sync)
  app.post('/api/auth/session', (req: Request, res: Response) => {
    const rawName = sanitizeText(String(req.body?.name || 'Community Sharer'), 60);
    const rawEmail = sanitizeText(String(req.body?.email || ''), 120).toLowerCase();
    const rawId = sanitizeText(String(req.body?.id || ''), 64);

    if (!rawEmail || !rawEmail.includes('@')) {
      res.status(400).json({ error: 'Valid email is required to sign in.' });
      return;
    }

    let profile = db.profiles.find((p) => p.email?.toLowerCase() === rawEmail);
    if (!profile) {
      const initials = rawName
        .split(' ')
        .map((s) => s[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || 'CD';
      const isAdmin = ADMIN_EMAILS.includes(rawEmail);
      profile = {
        id: rawId || `usr_${Date.now().toString(36)}`,
        name: rawName || rawEmail.split('@')[0],
        email: rawEmail,
        avatar: initials,
        points: 0,
        role: isAdmin ? 'admin' : 'user',
        couponsShared: 0,
      };
      db.profiles.push(profile);
      saveDatabase(db);
    }

    res.json({ profile });
  });

  // List approved, active coupons with search/filter/sort
  app.get('/api/coupons', (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const platform = String(req.query.platform || '').trim();
    const expiry = String(req.query.expiry || 'all').trim();
    const sort = String(req.query.sort || 'newest').trim();
    const voterKey = getVoterKey(req);

    // Auto-expire coupons whose deadline has passed
    let changed = false;
    db.coupons.forEach((c) => {
      if (c.status === 'approved' && new Date(c.expiryDate).getTime() <= Date.now()) {
        c.status = 'expired';
        changed = true;
      }
    });
    if (changed) saveDatabase(db);

    const now = Date.now();
    let list = db.coupons.filter((c) => {
      if (c.status !== 'approved') return false;
      if (shouldAutoHideCoupon(c.expiryDate, c.workedCount, c.failedCount)) return false;
      if (q) {
        const hay = `${c.brand} ${c.description} ${c.category} ${c.platform} ${c.terms || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category && category !== 'All' && c.category !== category) return false;
      if (platform && platform !== 'All' && c.platform !== platform) return false;

      const diffHours = (new Date(c.expiryDate).getTime() - now) / 3600000;
      if (expiry === '24h' && diffHours > 24) return false;
      if (expiry === '7d' && diffHours > 24 * 7) return false;
      if (expiry === '30d' && diffHours > 24 * 30) return false;

      return true;
    });

    if (sort === 'expiring') {
      list = list.sort(
        (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime(),
      );
    } else if (sort === 'most_worked') {
      list = list.sort((a, b) => {
        const scoreA = a.workedCount - a.failedCount * 2;
        const scoreB = b.workedCount - b.failedCount * 2;
        return scoreB - scoreA;
      });
    } else {
      list = list.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    }

    const enriched = list.map((c) => ({
      ...c,
      userVote: db.votes[c.id]?.[voterKey] ?? null,
    }));

    res.json({ coupons: enriched });
  });

  // Get single coupon by ID
  app.get('/api/coupons/:id', (req: Request, res: Response) => {
    const id = String(req.params.id);
    const voterKey = getVoterKey(req);
    const coupon = db.coupons.find((c) => c.id === id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    res.json({
      coupon: {
        ...coupon,
        userVote: db.votes[coupon.id]?.[voterKey] ?? null,
      },
    });
  });

  // Submit a new coupon (requires user session, enforces validation, PII guard, duplicate check, rate limit)
  app.post('/api/coupons', (req: Request, res: Response) => {
    const userId = String(req.header('x-user-id') || req.body?.userId || '').trim();
    if (!userId) {
      res.status(401).json({ error: 'Please sign in with Google before sharing a coupon.' });
      return;
    }

    const profile = db.profiles.find((p) => p.id === userId);
    if (!profile) {
      res.status(401).json({ error: 'User profile not found. Please sign in again.' });
      return;
    }

    // Rate limit: max 5 submissions per 15 minutes per user
    const now = Date.now();
    const recent = (db.rateLimits[userId] || []).filter((ts) => now - ts < 15 * 60 * 1000);
    if (recent.length >= 5) {
      res.status(429).json({
        error: 'Rate limit reached: you can share up to 5 coupons every 15 minutes.',
      });
      return;
    }

    const code = sanitizeCode(String(req.body?.code || ''));
    const brand = sanitizeText(String(req.body?.brand || ''), 50);
    const description = sanitizeText(String(req.body?.description || ''), 160);
    const categoryRaw = String(req.body?.category || 'Other');
    const platformRaw = String(req.body?.platform || 'Other');
    const expiryDateRaw = String(req.body?.expiryDate || '');
    const minOrder = sanitizeText(String(req.body?.minOrder || ''), 40);
    const terms = sanitizeText(String(req.body?.terms || ''), 240);

    if (!code || code.length < 3) {
      res.status(400).json({ error: 'Please paste a valid coupon code (at least 3 characters).' });
      return;
    }
    if (!brand || brand.length < 2) {
      res.status(400).json({ error: 'Please select or enter a brand name.' });
      return;
    }
    if (!description || description.length < 8) {
      res.status(400).json({
        error: 'Please enter a short description of the offer (at least 8 characters).',
      });
      return;
    }

    const expiryMs = new Date(expiryDateRaw).getTime();
    if (!expiryDateRaw || Number.isNaN(expiryMs) || expiryMs <= now) {
      res.status(400).json({ error: 'Please choose an expiry date in the future.' });
      return;
    }

    // PII & personal data guard across all text fields
    for (const field of [code, brand, description, minOrder, terms]) {
      const pii = detectSensitiveData(field);
      if (!pii.safe) {
        res.status(400).json({ error: pii.reason });
        return;
      }
    }

    // Duplicate check (same brand + normalized code among active/pending coupons)
    const normalizedCode = code.toLowerCase();
    const normalizedBrand = brand.toLowerCase();
    const duplicate = db.coupons.find(
      (c) =>
        c.status !== 'rejected' &&
        c.status !== 'expired' &&
        c.brand.toLowerCase() === normalizedBrand &&
        c.code.toLowerCase() === normalizedCode,
    );
    if (duplicate) {
      res.status(409).json({
        error: `This ${brand} code has already been shared by the community.`,
      });
      return;
    }

    const category: CouponCategory = CATEGORIES.includes(categoryRaw as CouponCategory)
      ? (categoryRaw as CouponCategory)
      : 'Other';
    const platform: CouponPlatform = PLATFORMS.includes(platformRaw as CouponPlatform)
      ? (platformRaw as CouponPlatform)
      : 'Other';

    const newCoupon: Coupon = {
      id: `cpn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      userId: profile.id,
      authorName: profile.name,
      authorAvatar: profile.avatar,
      brand,
      category,
      platform,
      code,
      description,
      expiryDate: new Date(expiryMs).toISOString(),
      minOrder: minOrder || undefined,
      terms: terms || undefined,
      status: 'approved', // Immediately available on community feed; admins & reports moderate
      workedCount: 1,
      failedCount: 0,
      createdAt: new Date().toISOString(),
    };

    db.coupons.unshift(newCoupon);
    profile.couponsShared += 1;
    profile.points += 15; // +15 points for sharing a clean coupon
    db.rateLimits[userId] = [...recent, now];
    saveDatabase(db);

    res.status(201).json({ coupon: newCoupon, profile });
  });

  // Vote on a coupon ("It worked" = 1, "Didn't work" = -1) — 1 vote per user/session
  app.post('/api/coupons/:id/vote', (req: Request, res: Response) => {
    const id = String(req.params.id);
    const value = req.body?.value === 1 ? 1 : req.body?.value === -1 ? -1 : null;
    if (!value) {
      res.status(400).json({ error: 'Invalid vote value.' });
      return;
    }

    const coupon = db.coupons.find((c) => c.id === id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }

    const voterKey = getVoterKey(req);
    if (!db.votes[id]) db.votes[id] = {};
    const prevVote = db.votes[id][voterKey];

    if (prevVote === value) {
      res.json({
        coupon: { ...coupon, userVote: prevVote },
        message: 'Vote already recorded.',
      });
      return;
    }

    // Undo previous vote if switching
    if (prevVote === 1) {
      coupon.workedCount = Math.max(0, coupon.workedCount - 1);
    } else if (prevVote === -1) {
      coupon.failedCount = Math.max(0, coupon.failedCount - 1);
    }

    db.votes[id][voterKey] = value;
    if (value === 1) {
      coupon.workedCount += 1;
      // Award contributor points when a coupon works for someone
      const author = db.profiles.find((p) => p.id === coupon.userId);
      if (author && prevVote !== 1) {
        author.points += 10;
      }
    } else {
      coupon.failedCount += 1;
    }

    // Auto-hide if fail threshold exceeded
    if (shouldAutoHideCoupon(coupon.expiryDate, coupon.workedCount, coupon.failedCount)) {
      coupon.status = 'expired';
    }

    saveDatabase(db);
    res.json({ coupon: { ...coupon, userVote: value } });
  });

  // Report a coupon
  app.post('/api/coupons/:id/report', (req: Request, res: Response) => {
    const id = String(req.params.id);
    const coupon = db.coupons.find((c) => c.id === id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }

    const validReasons = ['Spam', 'Fake or invalid', 'Personal data', 'Inappropriate'];
    const reason = validReasons.includes(req.body?.reason) ? req.body.reason : 'Fake or invalid';
    const details = sanitizeText(String(req.body?.details || ''), 240);
    const userId = String(req.header('x-user-id') || 'anonymous');
    const profile = db.profiles.find((p) => p.id === userId);

    const report: CouponReport = {
      id: `rep_${Date.now().toString(36)}`,
      couponId: coupon.id,
      couponBrand: coupon.brand,
      couponCode: coupon.code,
      userId,
      reporterName: profile?.name || 'Community Member',
      reason,
      details: details || undefined,
      createdAt: new Date().toISOString(),
      resolved: false,
    };

    db.reports.unshift(report);
    saveDatabase(db);
    res.status(201).json({ report });
  });

  // Leaderboard
  app.get('/api/leaderboard', (_req: Request, res: Response) => {
    const leaders = [...db.profiles]
      .sort((a, b) => b.points - a.points)
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        points: p.points,
        couponsShared: p.couponsShared,
      }));
    res.json({ leaders });
  });

  // Admin: verify access
  app.post('/api/admin/verify', (req: Request, res: Response) => {
    const passcode = String(req.body?.passcode || '').trim();
    if (isAdminUser(req) || (passcode && passcode === ADMIN_PASSCODE)) {
      res.json({ authorized: true });
      return;
    }
    res.status(403).json({ authorized: false, error: 'Invalid admin credentials.' });
  });

  // Admin: fetch moderation queue (all coupons + reports)
  app.get('/api/admin/queue', (req: Request, res: Response) => {
    if (!isAdminUser(req)) {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }
    res.json({
      coupons: db.coupons,
      reports: db.reports,
    });
  });

  // Admin: update coupon status (approve / reject / expired)
  app.patch('/api/admin/coupons/:id', (req: Request, res: Response) => {
    if (!isAdminUser(req)) {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }
    const id = String(req.params.id);
    const coupon = db.coupons.find((c) => c.id === id);
    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    const status = req.body?.status;
    if (['pending', 'approved', 'rejected', 'expired'].includes(status)) {
      coupon.status = status;
    }
    // Mark related reports resolved when moderated
    db.reports.forEach((r) => {
      if (r.couponId === id) r.resolved = true;
    });
    saveDatabase(db);
    res.json({ coupon });
  });

  // Admin: delete coupon permanently
  app.delete('/api/admin/coupons/:id', (req: Request, res: Response) => {
    if (!isAdminUser(req)) {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }
    const id = String(req.params.id);
    const before = db.coupons.length;
    db.coupons = db.coupons.filter((c) => c.id !== id);
    db.reports = db.reports.filter((r) => r.couponId !== id);
    if (db.coupons.length === before) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    saveDatabase(db);
    res.json({ deleted: true, id });
  });

  // Admin: dismiss report
  app.patch('/api/admin/reports/:id', (req: Request, res: Response) => {
    if (!isAdminUser(req)) {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }
    const id = String(req.params.id);
    const report = db.reports.find((r) => r.id === id);
    if (!report) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    report.resolved = Boolean(req.body?.resolved ?? true);
    saveDatabase(db);
    res.json({ report });
  });

  // Vite integration in development, static serve in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CouponDukaan server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
