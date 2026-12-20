import net from 'net';
import { env } from '../config/env';
import { ServiceReport } from '../../src/types/cyber';

export interface UrlReputationResult {
  confirmedMalicious: boolean;
  confirmedThreatName?: string;
  hasSuspiciousIndicator: boolean;
  warningSigns: string[];
  report: ServiceReport;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.replace('::ffff:', ''));
    }
    return false;
  }
  return true;
}

export function validateExternalUrl(rawUrl: string): { valid: boolean; normalizedUrl?: string; hostname?: string; reason?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { valid: false, reason: 'URL is empty or exceeds 2048 characters.' };
  }

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, reason: 'Only http:// and https:// links are allowed.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return { valid: false, reason: 'Local or internal hostnames cannot be scanned for security reasons.' };
    }
    if (net.isIP(host) && isPrivateOrReservedIp(host)) {
      return { valid: false, reason: 'Private or loopback IP addresses are blocked.' };
    }
    return { valid: true, normalizedUrl: parsed.toString(), hostname: host };
  } catch {
    return { valid: false, reason: 'The submitted value is not a valid web URL.' };
  }
}

export async function checkUrlReputation(urls: string[]): Promise<UrlReputationResult> {
  const start = Date.now();
  if (urls.length === 0) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator: false,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing API',
        category: 'url_reputation',
        status: 'skipped',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'No clickable URLs detected in this submission.',
        findings: ['Submit a website link or message containing a URL to query Google Safe Browsing.'],
      },
    };
  }

  const safeUrls: string[] = [];
  for (const u of urls) {
    const v = validateExternalUrl(u);
    if (v.valid && v.normalizedUrl) safeUrls.push(v.normalizedUrl);
  }

  if (safeUrls.length === 0) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator: true,
      warningSigns: ['Submitted URL uses a blocked, private, or malformed destination'],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing API',
        category: 'url_reputation',
        status: 'error',
        sourceType: 'local_engine',
        latencyMs: Date.now() - start,
        summary: 'Submitted URL failed safety validation (private/local or invalid scheme).',
        findings: ['Private network addresses and non-HTTP schemes are rejected.'],
        errorMessage: 'URL rejected by safety policy',
      },
    };
  }

  if (!env.safeBrowsingApiKey) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator: false,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing API',
        category: 'url_reputation',
        status: 'unavailable',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Google Safe Browsing API key is not configured on the server.',
        findings: [
          'Configure GOOGLE_SAFE_BROWSING_API_KEY in server secrets to enable live Safe Browsing lookups.',
        ],
        errorMessage: 'GOOGLE_SAFE_BROWSING_API_KEY not configured',
      },
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);

    const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(
      env.safeBrowsingApiKey
    )}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        client: { clientId: 'cyber-suraksha', clientVersion: '1.0.0' },
        threatInfo: {
          threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
          platformTypes: ['ANY_PLATFORM'],
          threatEntryTypes: ['URL'],
          threatEntries: safeUrls.map((url) => ({ url })),
        },
      }),
    });
    clearTimeout(timer);

    if (!response.ok) {
      throw new Error(`Safe Browsing API returned HTTP ${response.status}`);
    }

    const data = (await response.json()) as {
      matches?: Array<{ threatType: string; threat: { url: string } }>;
    };

    const matches = data.matches || [];
    if (matches.length > 0) {
      const threatLabel = matches[0].threatType.replace(/_/g, ' ');
      return {
        confirmedMalicious: true,
        confirmedThreatName: `Google Safe Browsing: ${threatLabel}`,
        hasSuspiciousIndicator: true,
        warningSigns: [`Confirmed malicious match (${threatLabel}) in Google Safe Browsing`],
        report: {
          id: 'url_reputation',
          name: 'Google Safe Browsing API',
          category: 'url_reputation',
          status: 'completed',
          sourceType: 'external_api',
          latencyMs: Date.now() - start,
          summary: `DANGEROUS: Flagged ${matches.length} confirmed threat match(es) (${threatLabel}).`,
          findings: matches.map((m) => `${m.threatType.replace(/_/g, ' ')} flagged on ${m.threat.url}`),
        },
      };
    }

    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator: false,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing API',
        category: 'url_reputation',
        status: 'completed',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'No known threats found in Google Safe Browsing.',
        findings: [`Checked ${safeUrls.length} URL(s) via Google Safe Browsing v4 without matches.`],
      },
    };
  } catch (err) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator: false,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing API',
        category: 'url_reputation',
        status: 'error',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Google Safe Browsing API request timed out or failed.',
        findings: ['Could not verify URL against Google Safe Browsing at this time.'],
        errorMessage: (err as Error).message,
      },
    };
  }
}
