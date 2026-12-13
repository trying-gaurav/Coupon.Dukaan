import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';

export type LiveDealType = 'coupon' | 'student' | 'offer';

export interface LiveDeal {
  id: string;
  dealType: LiveDealType;
  brand: string;
  title: string;
  code: string | null;
  discount: string;
  category: string;
  description: string;
  eligibility?: string;
  sourceName: string;
  sourceUrl: string;
  accent: 'cyan' | 'magenta' | 'yellow';
}

export interface LiveDealsPayload {
  updatedAt: string;
  source: 'snapshot' | 'live-search';
  groundingSources: Array<{ title: string; uri: string }>;
  deals: LiveDeal[];
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MANUAL_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes
let cachedLive: { fetchedAt: number; payload: LiveDealsPayload } | null = null;

function readSnapshotDeals(): LiveDealsPayload {
  try {
    const file = path.resolve(process.cwd(), 'src/data/dailyDeals.json');
    if (fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, 'utf-8')) as {
        updatedAt?: string;
        deals?: LiveDeal[];
      };
      return {
        updatedAt: raw.updatedAt || new Date().toISOString(),
        source: 'snapshot',
        groundingSources: [],
        deals: Array.isArray(raw.deals) ? raw.deals : [],
      };
    }
  } catch {
    // ignore fallback read error
  }
  return {
    updatedAt: new Date().toISOString(),
    source: 'snapshot',
    groundingSources: [],
    deals: [],
  };
}

export async function fetchGroundedLiveDeals(forceRefresh = false): Promise<LiveDealsPayload> {
  const now = Date.now();
  if (cachedLive) {
    const age = now - cachedLive.fetchedAt;
    if ((!forceRefresh && age < CACHE_TTL_MS) || (forceRefresh && age < MANUAL_COOLDOWN_MS)) {
      return cachedLive.payload;
    }
  }

  const snapshot = readSnapshotDeals();
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return snapshot;
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const today = new Date().toISOString().slice(0, 10);
    const prompt =
      `Today is ${today}. Search the live web for currently active, real Indian promo codes, ` +
      `official student deals (UNiDAYS, SheerID, GitHub Education, Spotify Student, Apple Education, Samsung Student, YouTube Premium Student), ` +
      `and ongoing brand/UPI/telecom offers (Zomato, Swiggy, Myntra, Ajio, Lenskart, MakeMyTrip, Jio, Airtel, Amazon Pay). ` +
      `ONLY include deals verified in live search results. Never invent fake coupon codes; set "code" to null if an offer is link-based. ` +
      `Return ONLY a valid JSON array of 9 to 12 items with fields: ` +
      `{"dealType":"coupon"|"student"|"offer","brand":string,"title":string,"code":string|null,"discount":string,"category":"Food"|"Fashion"|"Eyewear"|"Travel"|"Recharge"|"Electronics"|"Groceries"|"Other","description":string,"eligibility":string,"sourceName":string,"sourceUrl":string}.`;

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = (response.text ?? '').trim();
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    const parsed = jsonMatch ? (JSON.parse(jsonMatch[0]) as Array<Record<string, unknown>>) : [];

    const groundingChunks =
      response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const groundingSources = groundingChunks
      .map((c) => ({
        title: String(c.web?.title || 'Verified Web Source'),
        uri: String(c.web?.uri || ''),
      }))
      .filter((s) => s.uri.startsWith('http'))
      .slice(0, 8);

    const accents: Array<'cyan' | 'magenta' | 'yellow'> = ['cyan', 'magenta', 'yellow'];
    const liveDeals: LiveDeal[] = parsed
      .filter((item) => item && item.brand && item.title)
      .map((item, idx) => {
        const dt = String(item.dealType || 'offer');
        const dealType: LiveDealType =
          dt === 'coupon' || dt === 'student' || dt === 'offer' ? dt : 'offer';
        const urlCandidate = String(item.sourceUrl || '');
        const safeUrl = urlCandidate.startsWith('http')
          ? urlCandidate
          : groundingSources[idx % Math.max(1, groundingSources.length)]?.uri ||
            'https://coupondukaan.vercel.app';
        return {
          id: `live_${today}_${idx}`,
          dealType,
          brand: String(item.brand).slice(0, 40),
          title: String(item.title).slice(0, 90),
          code: item.code ? String(item.code).trim().slice(0, 40) : null,
          discount: String(item.discount || 'Live Offer').slice(0, 45),
          category: String(item.category || 'Other'),
          description: String(item.description || '').slice(0, 160),
          eligibility: item.eligibility ? String(item.eligibility).slice(0, 100) : undefined,
          sourceName: String(item.sourceName || 'Verified Source').slice(0, 40),
          sourceUrl: safeUrl,
          accent: accents[idx % accents.length],
        };
      });

    const seen = new Set(liveDeals.map((d) => `${d.brand.toLowerCase()}:${d.title.toLowerCase()}`));
    const mergedDeals = [
      ...liveDeals,
      ...snapshot.deals.filter(
        (d) => !seen.has(`${d.brand.toLowerCase()}:${d.title.toLowerCase()}`),
      ),
    ];

    const payload: LiveDealsPayload = {
      updatedAt: new Date().toISOString(),
      source: liveDeals.length > 0 ? 'live-search' : 'snapshot',
      groundingSources,
      deals: mergedDeals,
    };

    if (liveDeals.length > 0) {
      cachedLive = { fetchedAt: now, payload };
    }
    return payload;
  } catch (err) {
    console.warn('Live deal grounding fallback to snapshot:', err);
    return snapshot;
  }
}
