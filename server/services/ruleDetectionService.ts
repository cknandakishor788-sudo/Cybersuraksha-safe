import { ServiceReport } from '../../src/types/cyber';

export interface RuleDetectionResult {
  scoreContribution: number;
  warningSigns: string[];
  extractedUrls: string[];
  report: ServiceReport;
}

const SHORTENER_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'is.gd',
  'cutt.ly',
  'ow.ly',
  'goo.gl',
  'shorturl.at',
  'tiny.cc',
];

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.click', '.tk', '.ml', '.ga', '.cf', '.gq', '.buzz', '.icu', '.work'];

const IMPERSONATED_BRANDS = [
  'sbi',
  'hdfc',
  'icici',
  'axis',
  'kotak',
  'rbi',
  'paytm',
  'phonepe',
  'gpay',
  'google pay',
  'upi',
  'npci',
  'amazon',
  'flipkart',
  'indiapost',
  'india post',
  'income tax',
  'trai',
  'aadhaar',
  'uidai',
  'fedex',
  'dhl',
  'whatsapp',
  'instagram',
];

export function extractUrlsFromText(text: string): string[] {
  const regex = /\b((?:https?:\/\/|www\.)[^\s<>"'`()[\]{}]+)/gi;
  const matches = text.match(regex) || [];
  const normalized = matches.map((raw) => {
    const cleaned = raw.replace(/[.,;!?]+$/, '');
    return cleaned.startsWith('www.') ? `https://${cleaned}` : cleaned;
  });
  return Array.from(new Set(normalized)).slice(0, 10);
}

export function runRuleDetection(text: string, categoryId: string): RuleDetectionResult {
  const start = Date.now();
  const normalized = text.toLowerCase();
  const findings: string[] = [];
  const warningSigns: string[] = [];
  let score = 0;

  // 1. OTP / PIN / Password / CVV solicitation
  const credentialPatterns = [
    /\b(otp|one[\s-]?time[\s-]?password)\b/i,
    /\b(upi[\s-]?pin|atm[\s-]?pin|mpin|cvv|card[\s-]?number|password|passcode)\b/i,
    /\b(share|send|enter|forward|confirm).{0,35}\b(otp|pin|code|cvv|password)\b/i,
  ];
  if (credentialPatterns.some((re) => re.test(text))) {
    score += 32;
    warningSigns.push('Requests for OTP, PIN, password, or sensitive verification codes');
    findings.push('Detected explicit request or reference to OTP, UPI PIN, CVV, or login credentials.');
  }

  // 2. Urgency and fear-based threats
  const urgencyPatterns = [
    /\b(suspended|blocked|deactivated|frozen|terminated|disconnected|expired)\b/i,
    /\b(immediately|urgent|urgently|within\s+\d+\s*(hours?|hrs?|minutes?|mins?)|today only|last warning|final notice)\b/i,
    /\b(kyc\s*(pending|expired|update|blocked)|pan\s*update|account\s*will\s*be\s*closed)\b/i,
  ];
  const urgencyHits = urgencyPatterns.filter((re) => re.test(text)).length;
  if (urgencyHits > 0) {
    score += urgencyHits >= 2 ? 26 : 16;
    warningSigns.push('Suspicious urgency or threat of account suspension');
    findings.push('Message uses high-pressure deadlines or account-blocking threats to rush action.');
  }

  // 3. Payment, UPI collect, advance fee, or remote-access demands
  const paymentPatterns = [
    /\b(registration\s*fee|processing\s*fee|security\s*deposit|gst\s*charge|customs\s*fee|refundable\s*fee)\b/i,
    /\b(enter.{0,20}(upi\s*)?pin.{0,25}receive|scan.{0,20}qr.{0,20}receive|accept.{0,20}payment\s*request)\b/i,
    /\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*shar(e|ing))\b/i,
  ];
  if (paymentPatterns.some((re) => re.test(text))) {
    score += 30;
    warningSigns.push('Advance-fee demand, UPI receive trap, or remote screen-sharing request');
    findings.push('Detected high-risk payment manipulation, upfront fee demand, or remote-access app instruction.');
  }

  // 4. Prize / lottery / unrealistic guaranteed returns
  const baitPatterns = [
    /\b(congratulations|you\s*(have\s*)?won|lucky\s*draw|jackpot|cash\s*prize|lottery)\b/i,
    /\b(guaranteed\s*(profit|return|income)|double\s*your\s*money|zero\s*risk|vip\s*trading)\b/i,
    /\b(work[\s-]?from[\s-]?home|part[\s-]?time\s*job).{0,45}\b(rs\.?|inr|₹|\$)\s*\d+/i,
  ];
  if (baitPatterns.some((re) => re.test(text))) {
    score += 24;
    warningSigns.push('Unrealistic reward, lottery prize, or guaranteed high-return promise');
    findings.push('Detected classic prize-bait, lottery windfall, or guaranteed-profit investment phrasing.');
  }

  // 5. Brand impersonation cues
  const matchedBrands = IMPERSONATED_BRANDS.filter((b) => normalized.includes(b));
  if (matchedBrands.length > 0 && (urgencyHits > 0 || score > 0 || /http|www\.|bit\.ly/i.test(text))) {
    score += 14;
    warningSigns.push(`Potential impersonation referencing ${matchedBrands.slice(0, 3).join(', ').toUpperCase()}`);
    findings.push(`References well-known institutions (${matchedBrands.slice(0, 3).join(', ')}) alongside risk indicators.`);
  }

  // 6. Embedded URL inspection
  const extractedUrls = extractUrlsFromText(text);
  if (extractedUrls.length > 0) {
    warningSigns.push('Contains external clickable links requiring domain verification');
    findings.push(`Extracted ${extractedUrls.length} link indicator(s) for reputation inspection.`);
    for (const rawUrl of extractedUrls) {
      try {
        const parsed = new URL(rawUrl);
        const host = parsed.hostname.toLowerCase();
        if (SHORTENER_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
          score += 18;
          warningSigns.push('Uses URL shortener masking the true destination');
          findings.push(`Shortened URL host detected (${host}), which hides the final landing domain.`);
        }
        if (SUSPICIOUS_TLDS.some((tld) => host.endsWith(tld))) {
          score += 18;
          warningSigns.push('Uses high-risk or uncommon domain extension');
          findings.push(`Domain (${host}) uses an extension frequently abused in temporary scam campaigns.`);
        }
        if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
          score += 24;
          warningSigns.push('Link points directly to a raw IP address instead of a domain');
          findings.push(`Direct IP address URL detected (${host}) instead of an official corporate domain.`);
        }
        if (host.includes('xn--')) {
          score += 20;
          warningSigns.push('Punycode internationalized domain detected (possible lookalike spoofing)');
          findings.push(`Punycode domain (${host}) may disguise visually deceptive characters.`);
        }
        if (parsed.protocol === 'http:') {
          score += 10;
          findings.push(`Unencrypted HTTP link detected (${host}).`);
        }
      } catch {
        score += 8;
      }
    }
  }

  // Category alignment note
  if (score === 0 && text.trim().length > 0) {
    findings.push(`No high-severity static scam patterns matched for category "${categoryId}".`);
  }

  const boundedScore = Math.min(100, score);
  const uniqueWarnings = Array.from(new Set(warningSigns));

  return {
    scoreContribution: boundedScore,
    warningSigns: uniqueWarnings,
    extractedUrls,
    report: {
      id: 'rule_engine',
      name: 'Rule-Based Cybersecurity Engine',
      category: 'rule_engine',
      status: 'completed',
      sourceType: 'local_engine',
      latencyMs: Date.now() - start,
      summary:
        uniqueWarnings.length > 0
          ? `Matched ${uniqueWarnings.length} deterministic cyber-fraud indicator(s).`
          : 'No known static scam signatures matched in local pattern rules.',
      findings: findings.length > 0 ? findings : ['Analyzed text against OTP, UPI, urgency, fee, and URL heuristics.'],
    },
  };
}
