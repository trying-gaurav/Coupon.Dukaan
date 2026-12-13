export type PromoGroup = 'Jio' | 'Airtel' | 'Vi' | 'BSNL' | 'Brand & Student';

export interface PromoEvent {
  id: string;
  group: PromoGroup;
  provider: string;
  title: string;
  reward: string;
  eligibility: string;
  steps: string[];
  claimLabel: string;
  claimUrl: string;
  badgeColor: 'cyan' | 'magenta' | 'yellow';
}

export const PROMO_GROUPS: Array<'All' | PromoGroup> = [
  'All',
  'Jio',
  'Airtel',
  'Vi',
  'BSNL',
  'Brand & Student',
];

export const PROMO_EVENTS: PromoEvent[] = [
  {
    id: 'airtel-perplexity-pro',
    group: 'Airtel',
    provider: 'Airtel Thanks',
    title: 'Perplexity Pro Free Access',
    reward: 'Up to 12 Months Free Pro',
    eligibility: 'Active Airtel Prepaid, Postpaid, or Broadband users (varies by circle/plan).',
    steps: [
      'Open the Airtel Thanks app and sign in with your Airtel number.',
      'Go to Discover / Rewards & OTT Claims section.',
      'Tap the Perplexity Pro offer banner and claim using your linked email.',
    ],
    claimLabel: 'Open Airtel Thanks Info',
    claimUrl: 'https://www.airtel.in/airtel-thanks-app',
    badgeColor: 'magenta',
  },
  {
    id: 'jio-ott-cloud-perks',
    group: 'Jio',
    provider: 'MyJio',
    title: 'JioHotstar, JioCloud & Recharge Perks',
    reward: 'Free OTT + Cloud Storage',
    eligibility: 'Eligible Jio 5G / True 5G & select recharge plans.',
    steps: [
      'Open the MyJio app and tap the Coupons & Winnings or JioBenefits tab.',
      'Check active plan perks (JioHotstar / JioSaavn Pro / JioAICloud).',
      'Activate directly with one tap using your Jio number.',
    ],
    claimLabel: 'Open MyJio Offers',
    claimUrl: 'https://www.jio.com/selfcare/plans/mobility/prepaid-plans-list/',
    badgeColor: 'cyan',
  },
  {
    id: 'airtel-apple-music-xstream',
    group: 'Airtel',
    provider: 'Airtel Thanks',
    title: 'Apple Music / Xstream Play Trial',
    reward: 'Free Streaming Perks',
    eligibility: 'Select Airtel Postpaid, Broadband & ₹349+ prepaid users.',
    steps: [
      'Open Airtel Thanks -> Manage -> Claim Rewards.',
      'Select Apple Music or Airtel Xstream Play.',
      'Verify with your Airtel OTP to activate.',
    ],
    claimLabel: 'View Airtel Rewards',
    claimUrl: 'https://www.airtel.in/airtel-thanks-app',
    badgeColor: 'magenta',
  },
  {
    id: 'vi-weekend-ott',
    group: 'Vi',
    provider: 'Vi App',
    title: 'Vi Hero Unlimited & OTT Claims',
    reward: 'Free Night Data + Weekend Rollover',
    eligibility: 'Vi Prepaid Hero Unlimited recharge plans (₹299+ depending on circle).',
    steps: [
      'Open the Vi App and check the Hero Unlimited / Data Delights tab.',
      'Claim up to 2GB monthly backup data at no extra cost.',
      'Check Vi Movies & TV section for bundled OTT access.',
    ],
    claimLabel: 'Open Vi Offers',
    claimUrl: 'https://www.myvi.in/',
    badgeColor: 'yellow',
  },
  {
    id: 'bsnl-bitv-data',
    group: 'BSNL',
    provider: 'BSNL Selfcare',
    title: 'BSNL BiTV & Bonus Data Events',
    reward: 'Free Live TV & Festival Data',
    eligibility: 'BSNL Mobile subscribers across supported circles.',
    steps: [
      'Open the BSNL Selfcare app or BiTV portal.',
      'Sign in with your BSNL mobile number.',
      'Access free live TV channels and check active bonus data packs.',
    ],
    claimLabel: 'Open BSNL Portal',
    claimUrl: 'https://www.bsnl.co.in/',
    badgeColor: 'cyan',
  },
  {
    id: 'student-ai-pro',
    group: 'Brand & Student',
    provider: 'Student ID Perks',
    title: 'Free AI & Dev Tools for Students',
    reward: 'GitHub Pro, Gemini / Canva Edu',
    eligibility: 'Valid college/university .edu or institution email / ID card.',
    steps: [
      'Verify your student status with your college ID or .edu email.',
      'Claim GitHub Student Developer Pack, Canva for Education, or student AI trials.',
      'Check renewal dates before any paid period starts.',
    ],
    claimLabel: 'Check GitHub Student Pack',
    claimUrl: 'https://education.github.com/pack',
    badgeColor: 'yellow',
  },
];
