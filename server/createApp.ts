import { GoogleGenAI, Type } from '@google/genai';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import {
  detectSensitiveData,
  sanitizeCode,
  sanitizeText,
  shouldAutoHideCoupon,
} from '../src/lib/safety.ts';
import {
  calculateCouponPoints,
  CATEGORIES,
  Coupon,
  CouponCategory,
  CouponPlatform,
  CouponReport,
  PLATFORMS,
  Profile,
} from '../src/types/coupon.ts';
import { fetchGroundedLiveDeals } from './liveDeals.ts';
import { INITIAL_COUPONS, INITIAL_PROFILES, INITIAL_REPORTS } from './seedData.ts';

const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? '/tmp' : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'coupondukaan-db.json');

interface DatabaseState {
  profiles: Profile[];
  coupons: Coupon[];
  votes: Record<string, Record<string, 1 | -1>>;
  reports: CouponReport[];
  rateLimits: Record<string, number[]>;
}

function recalculateProfileStats(state: DatabaseState): void {
  const byId = new Map<string, Profile>();
  for (const p of state.profiles) {
    p.points = 0;
    p.couponsShared = 0;
    byId.set(p.id, p);
  }
  for (const coupon of state.coupons) {
    if (coupon.status === 'rejected') continue;
    let author = byId.get(coupon.userId);
    if (!author) {
      const name = coupon.authorName?.trim() || 'Community Member';
      author = {
        id: coupon.userId,
        name,
        avatar:
          coupon.authorAvatar ||
          name
            .split(' ')
            .map((s) => s[0])
            .join('')
            .toUpperCase()
            .slice(0, 2) ||
          'CD',
        points: 0,
        role: 'user',
        couponsShared: 0,
      };
      state.profiles.push(author);
      byId.set(author.id, author);
    }
    author.couponsShared += 1;
    author.points += calculateCouponPoints(coupon);
  }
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
        recalculateProfileStats(parsed);
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Initializing fresh Coupon.Dukaan database:', err);
  }

  const initial: DatabaseState = {
    profiles: INITIAL_PROFILES.map((p) => ({ ...p })),
    coupons: INITIAL_COUPONS.map((c) => ({ ...c })),
    votes: {},
    reports: INITIAL_REPORTS.map((r) => ({ ...r })),
    rateLimits: {},
  };
  recalculateProfileStats(initial);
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

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || 'coupondukaan1@gmail.com')
  .split(',')
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);
const ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();

function isAdminUser(req: Request): boolean {
  const email = String(req.header('x-user-email') || '').trim().toLowerCase();
  const passcode = String(req.header('x-admin-passcode') || '').trim();
  if (ADMIN_PASSCODE && passcode && passcode === ADMIN_PASSCODE) return true;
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

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, count: db.coupons.length });
  });

  app.post('/api/ai/search', async (req: Request, res: Response) => {
    const query = sanitizeText(String(req.body?.query || ''), 160);
    if (!query || query.length < 2) {
      res.status(400).json({ error: 'Please enter at least 2 characters to search with Gemini.' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Gemini search requires GEMINI_API_KEY in server environment variables.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const activeCoupons = db.coupons
        .filter(
          (c) =>
            c.status === 'approved' &&
            !shouldAutoHideCoupon(c.expiryDate, c.workedCount, c.failedCount),
        )
        .slice(0, 40)
        .map((c) => ({
          id: c.id,
          brand: c.brand,
          category: c.category,
          platform: c.platform,
          description: c.description,
          minOrder: c.minOrder || '',
          workedCount: c.workedCount,
        }));

      const today = new Date().toISOString().slice(0, 10);
      const prompt =
        `Today is ${today}. User search query on Coupon.Dukaan (Indian coupon & deals hub): "${query}".\n\n` +
        `1) Check these active community coupons on Coupon.Dukaan and pick up to 6 matching IDs:\n` +
        `${JSON.stringify(activeCoupons)}\n\n` +
        `2) Also search the live web using Google Search for up to 5 real, currently active Indian promo codes, student discounts, or brand/bank offers matching "${query}".\n` +
        `Never invent fake coupon codes; set "code" to null if an offer is link-based or automatic.\n` +
        `Return ONLY valid JSON matching this exact object shape (no markdown):\n` +
        `{"summary": string, "matchedCommunityIds": string[], "liveOffers": [{"brand": string, "title": string, "code": string|null, "discount": string, "description": string, "sourceName": string, "sourceUrl": string}]}`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = (response.text ?? '').trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      const parsed = jsonMatch ? (JSON.parse(jsonMatch[0]) as Record<string, unknown>) : {};

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = groundingChunks
        .map((c) => ({
          title: String(c.web?.title || 'Verified Web Source'),
          uri: String(c.web?.uri || ''),
        }))
        .filter((s) => /^https?:\/\//i.test(s.uri))
        .slice(0, 6);

      const validIdSet = new Set(activeCoupons.map((c) => c.id));
      const matchedCommunityIds = Array.isArray(parsed.matchedCommunityIds)
        ? parsed.matchedCommunityIds
            .map((id) => String(id))
            .filter((id) => validIdSet.has(id))
            .slice(0, 8)
        : [];

      const liveOffersRaw = Array.isArray(parsed.liveOffers)
        ? (parsed.liveOffers as Array<Record<string, unknown>>)
        : [];

      const liveOffers = liveOffersRaw
        .filter((o) => o && o.brand && o.title)
        .slice(0, 6)
        .map((o, idx) => {
          const urlCandidate = String(o.sourceUrl || '');
          const safeUrl = /^https?:\/\//i.test(urlCandidate)
            ? urlCandidate
            : sources[idx % Math.max(1, sources.length)]?.uri ||
              'https://coupondukaan.vercel.app';
          return {
            brand: sanitizeText(String(o.brand), 40),
            title: sanitizeText(String(o.title), 90),
            code: o.code ? sanitizeCode(String(o.code)) : null,
            discount: sanitizeText(String(o.discount || 'Live Offer'), 45),
            description: sanitizeText(String(o.description || ''), 160),
            sourceName: sanitizeText(String(o.sourceName || 'Verified Source'), 40),
            sourceUrl: safeUrl,
          };
        });

      res.json({
        summary: sanitizeText(
          String(
            parsed.summary ||
              `Found ${matchedCommunityIds.length} community matches and ${liveOffers.length} live web offers for "${query}".`,
          ),
          280,
        ),
        matchedCommunityIds,
        liveOffers,
        sources,
      });
    } catch (err) {
      console.error('Gemini AI search error:', err);
      res.status(502).json({
        error: 'Gemini search is temporarily unavailable. Please try again in a moment.',
      });
    }
  });

  app.get('/api/live-deals', async (req: Request, res: Response) => {
    const forceRefresh = req.query.refresh === '1';
    const payload = await fetchGroundedLiveDeals(forceRefresh);
    res.json(payload);
  });

  app.get('/api/config', (_req: Request, res: Response) => {
    res.json({
      upiId: process.env.VITE_UPI_ID || 'coupondukaan@upi',
      upiName: process.env.VITE_UPI_NAME || 'Coupon.Dukaan',
      supabaseConfigured: Boolean(
        process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY,
      ),
    });
  });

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
      const initials =
        rawName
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

  app.post('/api/coupons/extract', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Screenshot scanning requires GEMINI_API_KEY in server environment variables.',
      });
      return;
    }

    const imageBase64 = String(req.body?.imageBase64 || '').trim();
    const mimeType = String(req.body?.mimeType || 'image/jpeg').trim();
    if (!imageBase64 || !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      res.status(400).json({ error: 'Please upload a valid PNG, JPG, or WEBP screenshot.' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBase64,
              },
            },
            {
              text:
                'Extract the coupon details from this reward/scratch-card screenshot. ' +
                'Return empty string "" for any field not clearly visible. ' +
                'For expiryDate, format as YYYY-MM-DD if a date is shown.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              code: { type: Type.STRING, description: 'Exact coupon/promo code.' },
              brand: {
                type: Type.STRING,
                description: 'Brand or store name (e.g. BellaVita, Lenskart).',
              },
              category: {
                type: Type.STRING,
                description:
                  'Best match from: Food, Eyewear, Fashion, Travel, Recharge, Electronics, Groceries, Other.',
              },
              platform: {
                type: Type.STRING,
                description: 'Source app from: GPay, PhonePe, Paytm, Brand app, Other.',
              },
              description: {
                type: Type.STRING,
                description: 'Short offer summary, e.g. Flat ₹500 Off on Luxury Perfumes.',
              },
              expiryDate: {
                type: Type.STRING,
                description: 'Expiry date in YYYY-MM-DD format, or empty string.',
              },
              minOrder: {
                type: Type.STRING,
                description: 'Minimum order value if mentioned (e.g. ₹499 or No minimum order).',
              },
              terms: {
                type: Type.STRING,
                description: 'Short key terms/conditions if shown.',
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Record<string, string>;
      const safeCategory = CATEGORIES.includes(parsed.category as CouponCategory)
        ? (parsed.category as CouponCategory)
        : 'Other';
      const safePlatform = PLATFORMS.includes(parsed.platform as CouponPlatform)
        ? (parsed.platform as CouponPlatform)
        : 'Other';

      res.json({
        extracted: {
          code: sanitizeCode(String(parsed.code || '')),
          brand: sanitizeText(String(parsed.brand || ''), 50),
          category: safeCategory,
          platform: safePlatform,
          description: sanitizeText(String(parsed.description || ''), 160),
          expiryDate: /^\d{4}-\d{2}-\d{2}$/.test(String(parsed.expiryDate || ''))
            ? String(parsed.expiryDate)
            : '',
          minOrder: sanitizeText(String(parsed.minOrder || ''), 40),
          terms: sanitizeText(String(parsed.terms || ''), 240),
        },
      });
    } catch (err) {
      console.error('Screenshot extraction error:', err);
      res.status(500).json({ error: 'Could not read coupon details from this screenshot.' });
    }
  });

  app.get('/api/coupons', (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const category = String(req.query.category || '').trim();
    const platform = String(req.query.platform || '').trim();
    const expiry = String(req.query.expiry || 'all').trim();
    const sort = String(req.query.sort || 'newest').trim();
    const voterKey = getVoterKey(req);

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

    for (const field of [code, brand, description, minOrder, terms]) {
      const pii = detectSensitiveData(field);
      if (!pii.safe) {
        res.status(400).json({ error: pii.reason });
        return;
      }
    }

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
      status: 'approved',
      workedCount: 1,
      failedCount: 0,
      createdAt: new Date().toISOString(),
    };

    db.coupons.unshift(newCoupon);
    recalculateProfileStats(db);
    db.rateLimits[userId] = [...recent, now];
    saveDatabase(db);

    res.status(201).json({ coupon: newCoupon, profile });
  });

  app.post('/api/coupons/:id/vote', (req: Request, res: Response) => {
    const id = String(req.params.id);
    const value = req.body?.value === 1 ? 1 : req.body?.value === -1 ? -1 : null;
    if (!value) {
      res.status(400).json({ error: 'Invalid vote value.' });
      return;
    }

    let coupon = db.coupons.find((c) => c.id === id);
    const snapshot = req.body?.coupon as Partial<Coupon> | undefined;
    if (!coupon && snapshot && snapshot.id === id && snapshot.code && snapshot.brand) {
      coupon = {
        id,
        userId: sanitizeText(String(snapshot.userId || 'community'), 64),
        authorName: sanitizeText(String(snapshot.authorName || 'Community Member'), 60),
        authorAvatar: sanitizeText(String(snapshot.authorAvatar || 'CM'), 24),
        brand: sanitizeText(String(snapshot.brand), 50),
        category: CATEGORIES.includes(snapshot.category as CouponCategory)
          ? (snapshot.category as CouponCategory)
          : 'Other',
        platform: PLATFORMS.includes(snapshot.platform as CouponPlatform)
          ? (snapshot.platform as CouponPlatform)
          : 'Other',
        code: sanitizeCode(String(snapshot.code)),
        description: sanitizeText(String(snapshot.description || 'Community shared deal'), 160),
        expiryDate: String(snapshot.expiryDate || new Date(Date.now() + 7 * 86400000).toISOString()),
        minOrder: snapshot.minOrder ? sanitizeText(String(snapshot.minOrder), 40) : undefined,
        terms: snapshot.terms ? sanitizeText(String(snapshot.terms), 240) : undefined,
        status: 'approved',
        workedCount: Math.max(1, Number(snapshot.workedCount || 1)),
        failedCount: Math.max(0, Number(snapshot.failedCount || 0)),
        createdAt: String(snapshot.createdAt || new Date().toISOString()),
      };
      db.coupons.unshift(coupon);
      recalculateProfileStats(db);
    }

    if (!coupon) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }

    const voterKey = getVoterKey(req);
    if (value === 1 && voterKey === coupon.userId) {
      res.status(400).json({ error: 'You cannot mark your own coupon as working.' });
      return;
    }

    if (!db.votes[id]) db.votes[id] = {};
    const prevVote = db.votes[id][voterKey];

    if (prevVote === value) {
      res.json({
        coupon: { ...coupon, userVote: prevVote },
        message: 'Vote already recorded.',
      });
      return;
    }

    if (prevVote === 1) {
      coupon.workedCount = Math.max(0, coupon.workedCount - 1);
    } else if (prevVote === -1) {
      coupon.failedCount = Math.max(0, coupon.failedCount - 1);
    }

    db.votes[id][voterKey] = value;
    if (value === 1) {
      coupon.workedCount += 1;
    } else {
      coupon.failedCount += 1;
    }

    if (shouldAutoHideCoupon(coupon.expiryDate, coupon.workedCount, coupon.failedCount)) {
      coupon.status = 'expired';
    }

    recalculateProfileStats(db);
    saveDatabase(db);
    res.json({ coupon: { ...coupon, userVote: value } });
  });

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

  app.get('/api/leaderboard', (_req: Request, res: Response) => {
    recalculateProfileStats(db);
    const leaders = [...db.profiles]
      .filter((p) => p.couponsShared > 0 || p.points > 0)
      .sort((a, b) => b.points - a.points || b.couponsShared - a.couponsShared || a.name.localeCompare(b.name))
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        points: p.points,
        couponsShared: p.couponsShared,
      }));
    res.json({ leaders });
  });

  app.post('/api/admin/verify', (req: Request, res: Response) => {
    const passcode = String(req.body?.passcode || '').trim();
    if (isAdminUser(req) || (ADMIN_PASSCODE && passcode && passcode === ADMIN_PASSCODE)) {
      res.json({ authorized: true });
      return;
    }
    res.status(403).json({ authorized: false, error: 'Invalid admin credentials.' });
  });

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
    db.reports.forEach((r) => {
      if (r.couponId === id) r.resolved = true;
    });
    recalculateProfileStats(db);
    saveDatabase(db);
    res.json({ coupon });
  });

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
    recalculateProfileStats(db);
    saveDatabase(db);
    res.json({ deleted: true, id });
  });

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

  return app;
}
