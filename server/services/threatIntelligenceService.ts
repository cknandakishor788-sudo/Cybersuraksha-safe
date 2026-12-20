import dns from 'dns/promises';
import { env } from '../config/env';
import { ServiceReport } from '../../src/types/cyber';
import { isPrivateOrReservedIp, validateExternalUrl } from './urlReputationService';

export interface ThreatIntelResult {
  scoreContribution: number;
  warningSigns: string[];
  report: ServiceReport;
}

export async function checkThreatIntelligence(urls: string[]): Promise<ThreatIntelResult> {
  const start = Date.now();
  if (urls.length === 0) {
    return {
      scoreContribution: 0,
      warningSigns: [],
      report: {
        id: 'threat_intel',
        name: 'Domain & Threat Intelligence',
        category: 'threat_intel',
        status: 'skipped',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Skipped domain intelligence because no URL or domain was provided.',
        findings: ['Domain checks apply when a URL or clickable link is present.'],
      },
    };
  }

  const firstValid = urls.map(validateExternalUrl).find((v) => v.valid && v.hostname && v.normalizedUrl);
  if (!firstValid || !firstValid.hostname || !firstValid.normalizedUrl) {
    return {
      scoreContribution: 20,
      warningSigns: ['Invalid or disallowed domain target'],
      report: {
        id: 'threat_intel',
        name: 'Domain & Threat Intelligence',
        category: 'threat_intel',
        status: 'error',
        sourceType: 'local_engine',
        latencyMs: Date.now() - start,
        summary: 'Could not extract a safe public hostname for domain inspection.',
        findings: ['Domain target was blocked by SSRF/private-network safety checks.'],
      },
    };
  }

  const findings: string[] = [];
  const warningSigns: string[] = [];
  let scoreContribution = 0;

  // 1. Safe DNS verification (without making HTTP requests to the untrusted server)
  try {
    const resolved = await Promise.race([
      dns.lookup(firstValid.hostname, { all: true }),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('DNS lookup timed out')), 3500)),
    ]);
    const hasPrivateIp = resolved.some((addr) => isPrivateOrReservedIp(addr.address));
    if (hasPrivateIp) {
      scoreContribution += 35;
      warningSigns.push('Domain resolves to a private or reserved IP address');
      findings.push(`DNS resolution for ${firstValid.hostname} returned a restricted/non-public IP address.`);
    } else {
      findings.push(`DNS resolved ${firstValid.hostname} to ${resolved.length} public IP record(s).`);
    }
  } catch {
    scoreContribution += 10;
    findings.push(`Domain ${firstValid.hostname} did not resolve via public DNS or timed out.`);
  }

  // 2. VirusTotal API v3 domain/URL intelligence if configured
  if (!env.virusTotalApiKey) {
    return {
      scoreContribution,
      warningSigns,
      report: {
        id: 'threat_intel',
        name: 'Domain & Threat Intelligence',
        category: 'threat_intel',
        status: 'unavailable',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary:
          'DNS check completed locally, but VirusTotal Threat Intelligence API is not configured on this server.',
        findings: [
          ...findings,
          'Configure VIRUSTOTAL_API_KEY in server secrets to enable multi-vendor VirusTotal domain reputation queries.',
        ],
        errorMessage: 'VIRUSTOTAL_API_KEY not configured',
      },
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const domainEndpoint = `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(firstValid.hostname)}`;
    const vtRes = await fetch(domainEndpoint, {
      method: 'GET',
      headers: {
        'x-apikey': env.virusTotalApiKey,
        Accept: 'application/json',
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (vtRes.status === 429) {
      throw new Error('VirusTotal rate limit reached');
    }
    if (!vtRes.ok) {
      throw new Error(`VirusTotal returned HTTP ${vtRes.status}`);
    }

    const vtJson = (await vtRes.json()) as {
      data?: {
        attributes?: {
          last_analysis_stats?: { malicious?: number; suspicious?: number; harmless?: number; undetected?: number };
          reputation?: number;
        };
      };
    };

    const stats = vtJson.data?.attributes?.last_analysis_stats;
    const malicious = stats?.malicious ?? 0;
    const suspicious = stats?.suspicious ?? 0;
    const harmless = stats?.harmless ?? 0;

    if (malicious > 0 || suspicious > 0) {
      scoreContribution += Math.min(75, malicious * 20 + suspicious * 10);
      warningSigns.push(`VirusTotal engines flagged domain (${malicious} malicious, ${suspicious} suspicious)`);
    }

    findings.push(
      `VirusTotal domain stats for ${firstValid.hostname}: ${malicious} malicious, ${suspicious} suspicious, ${harmless} harmless.`
    );

    return {
      scoreContribution,
      warningSigns,
      report: {
        id: 'threat_intel',
        name: 'Domain & Threat Intelligence',
        category: 'threat_intel',
        status: 'completed',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary:
          malicious + suspicious > 0
            ? `VirusTotal flagged ${malicious} malicious and ${suspicious} suspicious vendor detections.`
            : `VirusTotal checked ${firstValid.hostname} with 0 malicious detections (still verify domain authenticity).`,
        findings,
      },
    };
  } catch (err) {
    return {
      scoreContribution,
      warningSigns,
      report: {
        id: 'threat_intel',
        name: 'Domain & Threat Intelligence',
        category: 'threat_intel',
        status: 'error',
        sourceType: 'external_api',
        latencyMs: Date.now() - start,
        summary: 'Local DNS check ran, but VirusTotal API query failed or hit a rate limit.',
        findings,
        errorMessage: (err as Error).message,
      },
    };
  }
}
