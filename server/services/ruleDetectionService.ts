import { ServiceReport } from '../../src/types/cyber';

export interface RuleDetectionResult {
  hasThreatIndicator: boolean;
  isSeverePattern: boolean;
  warningSigns: string[];
  detectedScamTypes: string[];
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
  const detectedScamTypes: string[] = [];
  let severeSignals = 0;

  // 1. OTP / PIN / Password / CVV solicitation
  const otpPattern = /\b(otp|one[\s-]?time[\s-]?password)\b/i;
  const credentialPatterns = [
    otpPattern,
    /\b(upi[\s-]?pin|atm[\s-]?pin|mpin|cvv|card[\s-]?number|password|passcode)\b/i,
    /\b(share|send|enter|forward|confirm).{0,35}\b(otp|pin|code|cvv|password)\b/i,
  ];
  if (credentialPatterns.some((re) => re.test(text))) {
    severeSignals += 1;
    if (otpPattern.test(text)) detectedScamTypes.push('OTP Scam');
    warningSigns.push('Requests for OTP, PIN, password, or sensitive verification codes');
    findings.push('Detected explicit request or reference to OTP, UPI PIN, CVV, or login credentials.');
  }

  // 2. Urgency and banking fear-based threats
  const urgencyPatterns = [
    /\b(suspended|blocked|deactivated|frozen|terminated|disconnected|expired)\b/i,
    /\b(immediately|urgent|urgently|within\s+\d+\s*(hours?|hrs?|minutes?|mins?)|today only|last warning|final notice)\b/i,
    /\b(kyc\s*(pending|expired|update|blocked)|pan\s*update|account\s*will\s*be\s*closed)\b/i,
  ];
  const urgencyHits = urgencyPatterns.filter((re) => re.test(text)).length;
  if (urgencyHits > 0) {
    if (/\b(kyc|pan|bank|account|netbanking|card|debit|credit)\b/i.test(text)) {
      detectedScamTypes.push('Banking Fraud');
    }
    warningSigns.push('Suspicious urgency or threat of account suspension');
    findings.push('Message uses high-pressure deadlines or account-blocking threats to rush action.');
  }

  // 3. Payment, UPI collect, advance fee, or fake customer care remote-access demands
  const upiPattern = /\b(upi\s*pin|scan.{0,20}qr.{0,20}receive|accept.{0,20}payment\s*request|collect\s*request|gpay|phonepe|paytm)\b/i;
  const remoteCarePattern = /\b(anydesk|teamviewer|quicksupport|rustdesk|screen\s*shar(e|ing)|customer\s*care|refund\s*desk|helpline)\b/i;
  const feePattern = /\b(registration\s*fee|processing\s*fee|security\s*deposit|gst\s*charge|customs\s*fee|refundable\s*fee)\b/i;

  if (upiPattern.test(text) && /\b(receive|pin|qr|refund|approve|pay|request)\b/i.test(text)) {
    severeSignals += 1;
    detectedScamTypes.push('UPI Payment Scam');
    warningSigns.push('Suspicious UPI payment request or QR-code receive claim');
    findings.push('Detected UPI payment manipulation or PIN/QR receive trap phrasing.');
  }

  if (remoteCarePattern.test(text) && /\b(install|download|code|share|anydesk|teamviewer|quicksupport|refund)\b/i.test(text)) {
    severeSignals += 1;
    detectedScamTypes.push('Fake Customer-Care Scam');
    warningSigns.push('Remote screen-sharing app or fake customer-care impersonation indicator');
    findings.push('Detected customer-care impersonation or remote access software demand.');
  }

  if (feePattern.test(text)) {
    severeSignals += 1;
    warningSigns.push('Advance-fee or refundable deposit demand');
    findings.push('Detected upfront registration, processing, customs, or security fee request.');
  }

  // 4. Fake job offers & lottery scams
  const jobPattern = /\b(work[\s-]?from[\s-]?home|part[\s-]?time\s*job|data\s*entry\s*job|selected\s*for.{0,20}job|hiring|recruitment|salary|per\s*week|per\s*day)\b/i;
  if (jobPattern.test(text) && (feePattern.test(text) || /\b(rs\.?|inr|₹|\$|earn|guaranteed|congratulations)\b/i.test(text))) {
    detectedScamTypes.push('Fake Job Offer');
    warningSigns.push('Unrealistic work-from-home job offer or recruitment fee bait');
    findings.push('Detected common fake job offer phrasing.');
  }

  const lotteryPattern = /\b(you\s*(have\s*)?won|lucky\s*draw|jackpot|cash\s*prize|lottery|winner)\b/i;
  if (lotteryPattern.test(text)) {
    detectedScamTypes.push('Lottery Scam');
    warningSigns.push('Unsolicited lottery, lucky draw, or prize winning notification');
    findings.push('Detected classic prize-bait or lottery windfall phrasing.');
  }

  // 5. Brand impersonation cues
  const matchedBrands = IMPERSONATED_BRANDS.filter((b) => normalized.includes(b));
  if (matchedBrands.length > 0 && (urgencyHits > 0 || warningSigns.length > 0 || /http|www\.|bit\.ly/i.test(text))) {
    warningSigns.push(`Potential impersonation referencing ${matchedBrands.slice(0, 3).join(', ').toUpperCase()}`);
    findings.push(`References well-known institutions (${matchedBrands.slice(0, 3).join(', ')}) alongside other risk indicators.`);
  }

  // 6. Embedded URL inspection & phishing/fake login indicators
  const extractedUrls = extractUrlsFromText(text);
  if (extractedUrls.length > 0) {
    findings.push(`Extracted ${extractedUrls.length} link indicator(s) for reputation inspection.`);
    for (const rawUrl of extractedUrls) {
      try {
        const parsed = new URL(rawUrl);
        const host = parsed.hostname.toLowerCase();
        const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
        let urlFlagged = false;

        if (SHORTENER_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`))) {
          urlFlagged = true;
          warningSigns.push('Uses URL shortener masking the true destination');
          findings.push(`Shortened URL host detected (${host}), which hides the final landing domain.`);
        }
        if (SUSPICIOUS_TLDS.some((tld) => host.endsWith(tld))) {
          urlFlagged = true;
          warningSigns.push('Uses high-risk or uncommon domain extension');
          findings.push(`Domain (${host}) uses an extension frequently abused in temporary scam campaigns.`);
        }
        if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
          urlFlagged = true;
          severeSignals += 1;
          warningSigns.push('Link points directly to a raw IP address instead of a domain');
          findings.push(`Direct IP address URL detected (${host}) instead of an official corporate domain.`);
        }
        if (host.includes('xn--')) {
          urlFlagged = true;
          severeSignals += 1;
          warningSigns.push('Punycode internationalized domain detected (possible lookalike spoofing)');
          findings.push(`Punycode domain (${host}) may disguise visually deceptive characters.`);
        }
        if (parsed.protocol === 'http:') {
          urlFlagged = true;
          warningSigns.push('Unencrypted HTTP link detected (no TLS encryption)');
          findings.push(`Unencrypted HTTP link detected (${host}).`);
        }
        if (/(login|signin|verify|kyc|update|secure|account|password|wallet)/.test(pathAndQuery) && matchedBrands.length > 0) {
          urlFlagged = true;
          severeSignals += 1;
          detectedScamTypes.push('Phishing / Fake Login');
          warningSigns.push('Possible fake login or credential verification path');
        }
        if (urlFlagged && !detectedScamTypes.includes('Phishing / Fake Login')) {
          detectedScamTypes.push('Suspicious Link');
        }
      } catch {
        warningSigns.push('Malformed or obscured URL format');
      }
    }
  }

  const uniqueWarnings = Array.from(new Set(warningSigns));
  const uniqueScamTypes = Array.from(new Set(detectedScamTypes));
  const hasThreatIndicator = uniqueWarnings.length > 0 || uniqueScamTypes.length > 0;

  if (!hasThreatIndicator && text.trim().length > 0) {
    findings.push(`No static scam patterns matched for category "${categoryId}".`);
  }

  return {
    hasThreatIndicator,
    isSeverePattern: severeSignals >= 2,
    warningSigns: uniqueWarnings,
    detectedScamTypes: uniqueScamTypes,
    extractedUrls,
    report: {
      id: 'rule_engine',
      name: 'Rule-Based Cybersecurity Engine',
      category: 'rule_engine',
      status: 'completed',
      sourceType: 'local_engine',
      latencyMs: Date.now() - start,
      summary: hasThreatIndicator
        ? `Flagged ${uniqueWarnings.length} threat indicator(s).`
        : 'No static scam signatures matched in local pattern rules.',
      findings: findings.length > 0 ? findings : ['Evaluated OTP, UPI, urgency, fee, job, lottery, and URL heuristics.'],
    },
  };
}
