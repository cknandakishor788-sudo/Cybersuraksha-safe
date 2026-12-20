import net from 'net';
import { env } from '../config/env';
import { ServiceReport } from '../../src/types/cyber';

export interface UrlReputationResult {
  scoreContribution: number;
  warningSigns: string[];
  report: ServiceReport;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 10) return true; // 10.0.0.0/8
    if (a === 127) return true; // 127.0.0.0/8
    if (a === 0) return true; // 0.0.0.0/8
    if (a === 169 && b === 254) return true; // 169.254.0.0/16
    if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
    if (a === 192 && b === 168) return true; // 192.168.0.0/16
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // Unique local
    if (lower.startsWith('fe80')) return true; // Link-local
    if (lower.startsWith('::ffff:')) {
      const mappedV4 = lower.replace('::ffff:', '');
      return isPrivateOrReservedIp(mappedV4);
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
      scoreContribution: 0,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'URL Reputation Check',
        category: 'url_reputation',
        status: 'skipped',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'No clickable URLs were submitted or detected in the content.',
        findings: ['Submit a web link or a message containing a URL to run external URL reputation checks.'],
      },
    };
  }

  const safeUrls: string[] = [];
  for (const u of urls) {
    const v = validateExternalUrl(u);
    if (v.valid && v.normalizedUrl) {
      safeUrls.push(v.normalizedUrl);
    }
  }

  if (safeUrls.length === 0) {
    return {
      scoreContribution: 25,
      warningSigns: ['Submitted URL uses a blocked, private, or malformed destination'],
      report: {
        id: 'url_reputation',
        name: 'URL Reputation Check',
        category: 'url_reputation',
        status: 'error',
        sourceType: 'local_engine',
        latencyMs: Date.now() - start,
        summary: 'Submitted URL failed safety validation (blocked private/local or invalid scheme).',
        findings: ['Private network addresses and non-HTTP schemes are rejected to protect platform security.'],
        errorMessage: 'URL rejected by safety policy',
      },
    };
  }

  if (!env.safeBrowsingApiKey) {
    return {
      scoreContribution: 0,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing Reputation',
        category: 'url_reputation',
        status: 'unavailable',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Google Safe Browsing API is not configured on this server; external blocklist lookup did not run.',
        findings: [
          `Prepared ${safeUrls.length} validated URL(s) safely without fetching them directly.`,
          'Configure GOOGLE_SAFE_BROWSING_API_KEY in server environment variables to enable live Safe Browsing lookups.',
        ],
        errorMessage: 'GOOGLE_SAFE_BROWSING_API_KEY not configured',
      },
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);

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
      const threatDescriptions = matches.map((m) => `${m.threatType} flagged on ${m.threat.url}`);
      return {
        scoreContribution: 85,
        warningSigns: ['Flagged by Google Safe Browsing threat feed'],
        report: {
          id: 'url_reputation',
          name: 'Google Safe Browsing Reputation',
          category: 'url_reputation',
          status: 'completed',
          sourceType: 'external_api',
          latencyMs: Date.now() - start,
          summary: `Google Safe Browsing flagged ${matches.length} threat match(es).`,
          findings: threatDescriptions,
        },
      };
    }

    return {
      scoreContribution: 0,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing Reputation',
        category: 'url_reputation',
        status: 'completed',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'No matches found in Google Safe Browsing at scan time (note: brand-new phishing links may not yet be listed).',
        findings: [
          `Checked ${safeUrls.length} URL(s) via Google Safe Browsing v4.`,
          'A clean lookup alone does not guarantee safety for newly created scam sites.',
        ],
      },
    };
  } catch (err) {
    return {
      scoreContribution: 0,
      warningSigns: [],
      report: {
        id: 'url_reputation',
        name: 'Google Safe Browsing Reputation',
        category: 'url_reputation',
        status: 'error',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Google Safe Browsing lookup failed or timed out.',
        findings: ['External reputation API did not respond in time; check local rule and AI indicators.'],
        errorMessage: (err as Error).message,
      },
    };
  }
}
