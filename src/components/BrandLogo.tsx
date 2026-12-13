import { useState } from 'react';
import { getBrandAccent } from '../lib/safety';

const BRAND_DOMAINS: Record<string, string> = {
  lenskart: 'lenskart.com',
  zomato: 'zomato.com',
  swiggy: 'swiggy.com',
  myntra: 'myntra.com',
  ajio: 'ajio.com',
  nykaa: 'nykaa.com',
  zepto: 'zeptonow.com',
  blinkit: 'blinkit.com',
  bigbasket: 'bigbasket.com',
  bookmyshow: 'bookmyshow.com',
  makemytrip: 'makemytrip.com',
  ixigo: 'ixigo.com',
  uber: 'uber.com',
  boat: 'boat-lifestyle.com',
  croma: 'croma.com',
  dominos: 'dominos.co.in',
  amazon: 'amazon.in',
  'amazon pay': 'amazon.in',
  flipkart: 'flipkart.com',
  airtel: 'airtel.in',
  'airtel thanks': 'airtel.in',
  jio: 'jio.com',
  myjio: 'jio.com',
  jiomart: 'jiomart.com',
  vi: 'myvi.in',
  'vi app': 'myvi.in',
  bsnl: 'bsnl.co.in',
  'bsnl selfcare': 'bsnl.co.in',
  mamaearth: 'mamaearth.in',
  klook: 'klook.com',
  decathlon: 'decathlon.in',
  puma: 'puma.com',
  gpay: 'pay.google.com',
  'google pay': 'pay.google.com',
  phonepe: 'phonepe.com',
  paytm: 'paytm.com',
  github: 'github.com',
  'github education': 'github.com',
  spotify: 'spotify.com',
  'spotify india': 'spotify.com',
  apple: 'apple.com',
  'apple education': 'apple.com',
  notion: 'notion.so',
  samsung: 'samsung.com',
  'samsung india': 'samsung.com',
  adobe: 'adobe.com',
  'student id perks': 'myunidays.com',
  unidays: 'myunidays.com',
  kfc: 'kfc.co.in',
  mcdonalds: 'mcdonaldsindia.com',
  starbucks: 'starbucks.in',
  ola: 'olacabs.com',
  rapido: 'rapido.bike',
  meesho: 'meesho.com',
  pharmeasy: 'pharmeasy.in',
  tatacliq: 'tatacliq.com',
  perplexity: 'perplexity.ai',
  canva: 'canva.com',
};

function resolveBrandDomain(brand: string): string | null {
  const normalized = brand
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return null;

  if (BRAND_DOMAINS[normalized]) {
    return BRAND_DOMAINS[normalized];
  }

  for (const [key, domain] of Object.entries(BRAND_DOMAINS)) {
    if (normalized.includes(key)) {
      return domain;
    }
  }

  const slug = normalized.replace(/[^a-z0-9]/g, '');
  if (slug.length >= 3) {
    return `${slug}.com`;
  }

  return null;
}

interface BrandLogoProps {
  brand: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: {
    box: 'h-4 w-4 rounded-[4px] p-[1px]',
    text: 'text-[8px]',
    px: 64,
  },
  sm: {
    box: 'h-8 w-8 rounded-lg p-1',
    text: 'text-xs',
    px: 64,
  },
  md: {
    box: 'h-11 w-11 rounded-xl p-1.5',
    text: 'text-sm',
    px: 128,
  },
  lg: {
    box: 'h-14 w-14 rounded-2xl p-2',
    text: 'text-lg',
    px: 128,
  },
};

export function BrandLogo({ brand, size = 'md', className = '' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = getBrandAccent(brand);
  const domain = resolveBrandDomain(brand);
  const sizing = SIZE_MAP[size];

  const initials =
    brand
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'CD';

  if (domain && !imgFailed) {
    const logoUrl = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=${sizing.px}`;
    return (
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-sm ${sizing.box} ${className}`}
        style={{
          border: `1px solid ${accent.hex}66`,
          boxShadow: size === 'xs' ? undefined : `0 0 16px -6px ${accent.glow}`,
        }}
      >
        <img
          src={logoUrl}
          alt={`${brand} logo`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center font-bold text-slate-900 dark:text-[#F4F1EA] ${sizing.box} ${sizing.text} ${className}`}
      style={{
        background: accent.bgTint,
        border: `1px solid ${accent.hex}55`,
        boxShadow: size === 'xs' ? undefined : `0 0 18px -6px ${accent.glow}`,
      }}
    >
      {initials}
    </span>
  );
}
