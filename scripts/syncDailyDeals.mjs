import { GoogleGenAI } from '@google/genai';
import fs from 'fs';
import path from 'path';

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.error('GEMINI_API_KEY missing.');
  process.exit(1);
}

const outPath = path.resolve(process.cwd(), 'src/data/dailyDeals.json');
const existing = JSON.parse(fs.readFileSync(outPath, 'utf-8'));

const ai = new GoogleGenAI({
  apiKey,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const today = new Date().toISOString().slice(0, 10);
const response = await ai.models.generateContent({
  model: 'gemini-4-hydrogen',
  contents:
    `Today is ${today}. Search the live web for currently active Indian promo codes, ` +
    `verified student deals (GitHub Student Pack, Spotify Student, Apple Education, Samsung Student, Notion Education, UNiDAYS/SheerID), ` +
    `and active Jio/Airtel/UPI/brand offers. Only include offers verified in live search results; never invent codes (use null for link-based deals). ` +
    `Return ONLY a JSON array of 10-12 deals with fields: dealType ("coupon"|"student"|"offer"), brand, title, code (string|null), discount, category, description, eligibility, sourceName, sourceUrl.`,
  config: { tools: [{ googleSearch: {} }] },
});

const match = (response.text || '').match(/\[[\s\S]*\]/);
if (!match) {
  console.log('No JSON array returned; keeping existing deals.');
  process.exit(0);
}

const parsed = JSON.parse(match[0]);
const accents = ['cyan', 'magenta', 'yellow'];
const fresh = parsed
  .filter((d) => d && d.brand && d.title && String(d.sourceUrl || '').startsWith('http'))
  .map((d, i) => ({
    id: `auto_${today}_${i}`,
    dealType: ['coupon', 'student', 'offer'].includes(d.dealType) ? d.dealType : 'offer',
    brand: String(d.brand).slice(0, 40),
    title: String(d.title).slice(0, 90),
    code: d.code ? String(d.code).trim().slice(0, 40) : null,
    discount: String(d.discount || 'Live Offer').slice(0, 45),
    category: String(d.category || 'Other'),
    description: String(d.description || '').slice(0, 160),
    eligibility: d.eligibility ? String(d.eligibility).slice(0, 100) : undefined,
    sourceName: String(d.sourceName || 'Verified Source').slice(0, 40),
    sourceUrl: String(d.sourceUrl),
    accent: accents[i % accents.length],
  }));

if (fresh.length > 0) {
  const seen = new Set(fresh.map((d) => `${d.brand.toLowerCase()}:${d.title.toLowerCase()}`));
  const evergreenStudents = (existing.deals || []).filter(
    (d) => d.dealType === 'student' && !seen.has(`${d.brand.toLowerCase()}:${d.title.toLowerCase()}`),
  );
  fs.writeFileSync(
    outPath,
    JSON.stringify(
      { updatedAt: new Date().toISOString(), deals: [...fresh, ...evergreenStudents].slice(0, 18) },
      null,
      2,
    ),
  );
  console.log(`Updated ${fresh.length} live deals for ${today}.`);
}
