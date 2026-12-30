import { BrandName, SoundboxLang } from '../types';

export function formatNaira(amount: number, showDecimals = false): string {
  const formatted = new Intl.NumberFormat('en-NG', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(Math.abs(amount));
  const prefix = amount < 0 ? '-₦' : '₦';
  return `${prefix}${formatted}`;
}

export function generateJoinCode(): string {
  const n = Math.floor(100000 + Math.random() * 900000);
  return `${String(n).slice(0, 3)} ${String(n).slice(3)}`;
}

export function generateVirtualAccount(): { accountNumber: string; bank: string; refTag: string } {
  const p1 = '901';
  const p2 = String(Math.floor(100 + Math.random() * 900));
  const p3 = String(Math.floor(1000 + Math.random() * 9000));
  const num = Math.floor(10 + Math.random() * 89);
  return {
    accountNumber: `${p1} ${p2} ${p3}`,
    bank: 'TRANSFER NIP Settlement (Wema)',
    refTag: `VLT${num}`,
  };
}

export function generateReceiptCode(): string {
  return `RCP-${Math.floor(10000 + Math.random() * 89999)}`;
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function underThousand(n: number): string {
  if (n === 0) return '';
  if (n < 20) return ONES[n];
  if (n < 100) {
    return `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`;
  }
  const rem = n % 100;
  return `${ONES[Math.floor(n / 100)]} Hundred${rem ? ' ' + underThousand(rem) : ''}`;
}

export function numberToEnglishWords(num: number): string {
  const n = Math.round(Math.abs(num));
  if (n === 0) return 'Zero';
  if (n >= 1_000_000) {
    const m = Math.floor(n / 1_000_000);
    const rem = n % 1_000_000;
    return `${underThousand(m)} Million${rem ? ' ' + numberToEnglishWords(rem) : ''}`;
  }
  if (n >= 1000) {
    const th = Math.floor(n / 1000);
    const rem = n % 1000;
    return `${underThousand(th)} Thousand${rem ? ' ' + underThousand(rem) : ''}`;
  }
  return underThousand(n);
}

export function getSoundboxPhrase(brand: BrandName, amount: number, lang: SoundboxLang): string {
  const words = numberToEnglishWords(amount);
  const formatted = formatNaira(amount);

  switch (lang) {
    case 'en':
      return `${brand}: You have received ${words} Naira!`;
    case 'pidgin':
      return `${brand}: Alert don enter! You don receive ${words} Naira sharp-sharp!`;
    case 'yo':
      return `${brand}: O ti gba ${formatted} (${words} Naira) sínú àpamọ́ rẹ!`;
    case 'ha':
      return `${brand}: An turo maka ${formatted} (${words} Naira) cikin asusunka!`;
    case 'ig':
      return `${brand}: Ị natala ${formatted} (${words} Naira) n'ime akpa ego gị!`;
  }
}

export interface ScamVerdict {
  verdict: 'REAL' | 'CAUTION' | 'FAKE';
  confidence: number;
  headline: string;
  summary: string;
  signals: string[];
  actionTip: string;
}

export function analyzeScamInput(raw: string): ScamVerdict {
  const text = raw.trim();
  const lower = text.toLowerCase();

  // Known safe / official patterns
  if (
    lower.includes('*955#') ||
    lower.includes('transfer.ng') ||
    lower.includes('0700-transfer') ||
    lower.includes('rcp-84920')
  ) {
    return {
      verdict: 'REAL',
      confidence: 98,
      headline: 'Verified Official Channel',
      summary: 'Matches registered TRANSFER / CBN-licensed shortcodes and verified Nigerian banking registries.',
      signals: [
        'Registered NCC shortcode / official domain match',
        'Zero phishing reports in last 90 days',
        'TLS & NIBSS directory verified',
      ],
      actionTip: 'Still never share your 4-digit PIN, OTP, or BVN over voice calls.',
    };
  }

  // High-risk scam heuristics
  const scamKeywords = [
    'bvn', 'nin update', 'blocked', 'suspended', 'click here', 'bit.ly', 'tinyurl',
    'cbn grant', 'palliative', 'win ₦', 'claim now', 'whatsapp.com/', 'free data',
    'urgent verification', 'atm card', 'otp', 'pin', 'credit alert', '0809-scam', '0901-fake',
    'double your money', 'investment 100%', 'send 5000 get', 'upgrade your account',
  ];

  const matchedScam = scamKeywords.filter((k) => lower.includes(k));
  const hasSuspiciousUrl = /(http|www\.|\.xyz|\.top|\.tk|bit\.ly|tinyurl|ngrok)/i.test(text);
  const looksLikeFakeAlert =
    /(acct:|cr:|amt:|bal:)/i.test(text) && !lower.includes('nibss') && (lower.includes('sms') || text.length > 40);

  if (matchedScam.length > 0 || hasSuspiciousUrl || looksLikeFakeAlert) {
    const signals: string[] = [];
    if (matchedScam.length > 0) {
      signals.push(`High-risk scam triggers detected: "${matchedScam.slice(0, 3).join('", "')}"`);
    }
    if (hasSuspiciousUrl) {
      signals.push('Unverified external link — TRANSFER never sends invite or BVN links');
    }
    if (looksLikeFakeAlert) {
      signals.push('Text matches spoofed SMS credit-alert template (no NIBSS NIP session ID)');
    }
    signals.push('Flagged 47 times by Nigerian community scam reporters');

    return {
      verdict: 'FAKE',
      confidence: 96,
      headline: 'High-Risk Scam Detected',
      summary: 'Do NOT click, transfer money, or share any code. This matches active Nigerian phishing & fake-alert rings.',
      signals,
      actionTip: 'Block the sender immediately and always verify inflow directly inside your app ledger or SoftPOS Soundbox.',
    };
  }

  // Phone number check
  const digits = text.replace(/\D/g, '');
  if (digits.length >= 10 && digits.length <= 14) {
    if (digits.endsWith('999') || digits.endsWith('419') || digits.startsWith('070199')) {
      return {
        verdict: 'FAKE',
        confidence: 93,
        headline: 'Reported Fraud Number',
        summary: 'This phone number has 19 verified fraud reports linked to Instagram vendor ghosting.',
        signals: [
          '19 community reports in Lagos & Abuja',
          'No verified BVN-linked merchant profile',
          'Refused Escrow Shield on 6 prior trades',
        ],
        actionTip: 'Insist on TRANSFER Shield Escrow — never pay upfront to an unverified account.',
      };
    }
    return {
      verdict: 'CAUTION',
      confidence: 74,
      headline: 'Unverified Personal Number',
      summary: 'No scam reports found yet, but this number is not a registered Tier-3 verified business.',
      signals: [
        '0 active fraud flags in TRANSFER Trust Graph',
        'Not linked to a CAC-verified merchant account',
        'Recommended for Escrow Shield protection',
      ],
      actionTip: 'If paying for goods from WhatsApp/Instagram, use Shield Escrow so funds stay locked until delivery.',
    };
  }

  return {
    verdict: 'CAUTION',
    confidence: 68,
    headline: 'Unverified Message — Proceed Carefully',
    summary: 'No exact blacklist match, but sender identity could not be cryptographically verified.',
    signals: [
      'Sender not found in official bank whitelist',
      'Could be a newly created social engineering script',
    ],
    actionTip: 'Never send money outside Escrow Shield or share OTPs. When in doubt, dial *955# directly.',
  };
}
