# CouponDukaan — Setup, Deployment & Future Ideas

## 1. Local Development

1. Copy `.env.example` to `.env` and fill in your values (`VITE_UPI_ID`, `ADMIN_EMAILS`, `ADMIN_PASSCODE`).
2. Place your custom **Milk Run** font file at `/public/fonts/MilkRun.woff2` (automatically loaded via `@font-face` with Google Font `Chewy` as fallback).
3. Your UPI QR code is configured at `/public/assets/aistudio/image_42a7b7bf.png` (and rendered inside the **Buy Me a Coffee** modal).
4. Install dependencies and start the server:
   ```bash
   npm install
   npm run dev
   ```
   The app runs at `http://localhost:3000`.

## 2. Supabase Database & Google OAuth Setup

1. Create a free Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run `supabase/schema.sql` to create `profiles`, `coupons`, `votes`, `reports`, Row Level Security (RLS) policies, and the automated trust-score trigger.
3. In **Authentication -> Providers -> Google**, enable Google OAuth and add your production callback URL (`https://your-domain.vercel.app/auth/callback`).
4. Add `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to your environment variables.

## 3. Deploying to Vercel / Cloud Run

- **Build command:** `npm run build`
- **Start command:** `npm run start`
- **Environment variables:** Copy all keys from `.env.example` into your hosting dashboard.

## 4. Admin Moderation

- Open `/admin` and unlock with either an email listed in `ADMIN_EMAILS` or the `ADMIN_PASSCODE` (dev default: `dukaan-admin-2026`).
- Approve pending drops, hide reported coupons, dismiss reports, or permanently delete spam listings.

## 5. Future Product Ideas

- **Browser Extension (Chrome / Edge):** Auto-detect checkout pages (Lenskart, Zomato, Myntra) and surface top-rated CouponDukaan codes in one click.
- **WhatsApp Share Cards:** One-tap "Share on WhatsApp" deep link generating clean preview cards with expiry countdown and worked percentage.
- **Brand-Verified Partner Badges:** Allow participating D2C brands to verify official seasonal drop batches while keeping community recycling central.
- **Expiry Reminder Push Notifications:** Optional Web Push reminder 2 hours before a saved coupon expires.
