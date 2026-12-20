import dns from 'dns/promises';
import { env } from '../config/env';
import { ServiceReport } from '../../src/types/cyber';
import { isPrivateOrReservedIp, validateExternalUrl } from './urlReputationService';

export interface ThreatIntelResult {
  confirmedMalicious: boolean;
  confirmedThreatName?: string;
  hasSuspiciousIndicator: boolean;
  warningSigns: string[];
  report: ServiceReport;
}

function toVirusTotalUrlId(url: string): string {
  return Buffer.from(url, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

export async function checkThreatIntelligence(urls: string[]): Promise<ThreatIntelResult> {
  const start = Date.now();
  if (urls.length === 0) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator: false,
      warningSigns: [],
      report: {
        id: 'threat_intel',
        name: 'VirusTotal API',
        category: 'threat_intel',
        status: 'skipped',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Skipped VirusTotal check because no URL or domain was provided.',
        findings: ['Submit a website link or message containing a URL to query VirusTotal.'],
      },
    };
  }

  const firstValid = urls.map(validateExternalUrl).find((v) => v.valid && v.hostname && v.normalizedUrl);
  if (!firstValid || !firstValid.hostname || !firstValid.normalizedUrl) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator: true,
      warningSigns: ['Invalid, private, or disallowed domain target'],
      report: {
        id: 'threat_intel',
        name: 'VirusTotal API',
        category: 'threat_intel',
        status: 'error',
        sourceType: 'local_engine',
        latencyMs: Date.now() - start,
        summary: 'Could not extract a safe public hostname for VirusTotal inspection.',
        findings: ['Domain target was blocked by private-network safety validation.'],
      },
    };
  }

  const findings: string[] = [];
  const warningSigns: string[] = [];
  let hasSuspiciousIndicator = false;

  // 1. Fast DNS verification (3s cap; never opens an HTTP request to untrusted site)
  try {
    const resolved = await Promise.race([
      dns.lookup(firstValid.hostname, { all: true }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('DNS lookup timed out')), 3000)),
    ]);
    const hasPrivateIp = resolved.some((addr) => isPrivateOrReservedIp(addr.address));
    if (hasPrivateIp) {
      hasSuspiciousIndicator = true;
      warningSigns.push('Domain resolves to a private or reserved IP address');
      findings.push(`DNS resolution for ${firstValid.hostname} returned a restricted/non-public IP address.`);
    } else {
      findings.push(`DNS resolved ${firstValid.hostname} to ${resolved.length} public IP record(s).`);
    }
  } catch {
    hasSuspiciousIndicator = true;
    warningSigns.push('Domain failed to resolve via public DNS');
    findings.push(`Domain ${firstValid.hostname} did not resolve via public DNS or timed out.`);
  }

  // 2. VirusTotal API v3 (URL lookup first, domain fallback)
  if (!env.virusTotalApiKey) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator,
      warningSigns,
      report: {
        id: 'threat_intel',
        name: 'VirusTotal API',
        category: 'threat_intel',
        status: 'unavailable',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'VirusTotal API key is not configured on the server (local DNS check ran only).',
        findings: [
          ...findings,
          'Configure VIRUSTOTAL_API_KEY in server secrets to enable live VirusTotal checks.',
        ],
        errorMessage: 'VIRUSTOTAL_API_KEY not configured',
      },
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const headers = {
      'x-apikey': env.virusTotalApiKey,
      Accept: 'application/json',
    };

    const urlId = toVirusTotalUrlId(firstValid.normalizedUrl);
    let targetLabel = `URL ${firstValid.normalizedUrl}`;
    let vtRes = await fetch(`https://www.virustotal.com/api/v3/urls/${encodeURIComponent(urlId)}`, {
      method: 'GET',
      headers,
      signal: controller.signal,
    });

    if (vtRes.status === 404) {
      targetLabel = `domain ${firstValid.hostname}`;
      vtRes = await fetch(
        `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(firstValid.hostname)}`,
        { method: 'GET', headers, signal: controller.signal }
      );
    }

    clearTimeout(timer);

    if (vtRes.status === 429) {
      throw new Error('VirusTotal API rate limit reached');
    }
    if (vtRes.status === 404) {
      return {
        confirmedMalicious: false,
        hasSuspiciousIndicator: true,
        warningSigns: [
          ...warningSigns,
          'No prior VirusTotal reputation history found for this URL/domain',
        ],
        report: {
          id: 'threat_intel',
          name: 'VirusTotal API',
          category: 'threat_intel',
          status: 'completed',
          sourceType: 'external_api',
          latencyMs: Date.now() - start,
          summary: `No existing VirusTotal record found for ${firstValid.hostname}.`,
          findings: [
            ...findings,
            'Newly created phishing websites often have no prior VirusTotal history.',
          ],
        },
      };
    }
    if (!vtRes.ok) {
      throw new Error(`VirusTotal returned HTTP ${vtRes.status}`);
    }

    const vtJson = (await vtRes.json()) as {
      data?: {
        attributes?: {
          last_analysis_stats?: {
            malicious?: number;
            suspicious?: number;
            harmless?: number;
            undetected?: number;
          };
        };
      };
    };

    const stats = vtJson.data?.attributes?.last_analysis_stats;
    const malicious = stats?.malicious ?? 0;
    const suspicious = stats?.suspicious ?? 0;
    const harmless = stats?.harmless ?? 0;

    if (malicious > 0) {
      return {
        confirmedMalicious: true,
        confirmedThreatName: 'Malicious URL / Domain (VirusTotal)',
        hasSuspiciousIndicator: true,
        warningSigns: [
          ...warningSigns,
          `Confirmed malicious threat flagged by ${malicious} VirusTotal security engine(s)`,
        ],
        report: {
          id: 'threat_intel',
          name: 'VirusTotal API',
          category: 'threat_intel',
          status: 'completed',
          sourceType: 'external_api',
          latencyMs: Date.now() - start,
          summary: `DANGEROUS: ${malicious} VirusTotal engine(s) flagged ${targetLabel} as malicious.`,
          findings: [
            ...findings,
            `Malicious detections: ${malicious}, suspicious: ${suspicious}, harmless: ${harmless}.`,
          ],
        },
      };
    }

    if (suspicious > 0) {
      return {
        confirmedMalicious: false,
        hasSuspiciousIndicator: true,
        warningSigns: [
          ...warningSigns,
          `Flagged as suspicious by ${suspicious} VirusTotal security engine(s)`,
        ],
        report: {
          id: 'threat_intel',
          name: 'VirusTotal API',
          category: 'threat_intel',
          status: 'completed',
          sourceType: 'external_api',
          latencyMs: Date.now() - start,
          summary: `WARNING: ${suspicious} VirusTotal engine(s) marked ${targetLabel} as suspicious.`,
          findings: [
            ...findings,
            `Suspicious detections: ${suspicious}, harmless: ${harmless}.`,
          ],
        },
      };
    }

    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator,
      warningSigns,
      report: {
        id: 'threat_intel',
        name: 'VirusTotal API',
        category: 'threat_intel',
        status: 'completed',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: `VirusTotal found no malicious or suspicious detections for ${targetLabel}.`,
        findings: [...findings, `Harmless reports: ${harmless}.`],
      },
    };
  } catch (err) {
    return {
      confirmedMalicious: false,
      hasSuspiciousIndicator,
      warningSigns,
      report: {
        id: 'threat_intel',
        name: 'VirusTotal API',
        category: 'threat_intel',
        status: 'error',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Local DNS check ran, but VirusTotal API timed out or hit a rate limit.',
        findings,
        errorMessage: (err as Error).message,
      },
    };
  }
}
