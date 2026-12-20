import crypto from 'crypto';
import {
  InputMethod,
  ServiceReport,
  ThreatAnalysisReport,
  ThreatStatus,
} from '../../src/types/cyber';
import { RuleDetectionResult } from './ruleDetectionService';
import { AiAnalysisOutput } from './aiAnalysisService';
import { UrlReputationResult } from './urlReputationService';
import { ThreatIntelResult } from './threatIntelligenceService';

const DEFAULT_SAFETY_ACTIONS = [
  'Do not click unfamiliar links or download unknown attachments or APK files.',
  'Never share your OTP, UPI PIN, ATM PIN, CVV, or banking password with anyone.',
  'Do not transfer money or pay any registration/processing fee to receive a prize, refund, or job.',
  'Verify any claim directly through the organization’s official app, website, or customer care number.',
  'If you lost money or suspect cyber fraud in India, dial 1930 immediately and report on https://cybercrime.gov.in/.',
];

export function buildFinalRiskReport(params: {
  categoryId: string;
  categoryName: string;
  inputMethod: InputMethod;
  submittedPreview: string;
  submittedUrl?: string;
  extractedText?: string;
  ocrEngineUsed?: string;
  ocrReport?: ServiceReport;
  ruleResult: RuleDetectionResult;
  aiResult: AiAnalysisOutput;
  urlResult: UrlReputationResult;
  intelResult: ThreatIntelResult;
}): ThreatAnalysisReport {
  const services: ServiceReport[] = [];
  if (params.ocrReport) services.push(params.ocrReport);
  services.push(params.aiResult.report);
  services.push(params.urlResult.report);
  services.push(params.intelResult.report);
  services.push(params.ruleResult.report);

  const safeBrowsingCompleted = params.urlResult.report.status === 'completed';
  const virusTotalCompleted = params.intelResult.report.status === 'completed';
  const aiCompleted = params.aiResult.available;
  const hasUrlToCheck = Boolean(params.submittedUrl) || params.ruleResult.extractedUrls.length > 0;
  const hasReadableContent =
    (params.extractedText || params.submittedPreview).trim().length >= 5 &&
    !(params.inputMethod === 'screenshot' && !params.extractedText && !aiCompleted);

  const confirmedMalicious =
    params.urlResult.confirmedMalicious || params.intelResult.confirmedMalicious;
  const anyThreatIndicator =
    params.urlResult.hasSuspiciousIndicator ||
    params.intelResult.hasSuspiciousIndicator ||
    params.ruleResult.hasThreatIndicator ||
    params.aiResult.verdict === 'WARNING' ||
    params.aiResult.verdict === 'DANGEROUS';

  let status: ThreatStatus;
  let threatName: string;
  let detectionReason: string;
  let primarySafetyAction: string;
  let inconclusiveReason: string | undefined;

  if (confirmedMalicious) {
    // Immediate DANGEROUS if any reliable external security source confirms malicious threat
    status = 'DANGEROUS';
    threatName =
      params.urlResult.confirmedThreatName ||
      params.intelResult.confirmedThreatName ||
      'Confirmed Malicious Threat';
    detectionReason =
      'A reliable security reputation service confirmed this link or domain as malicious.';
    primarySafetyAction =
      'Do not open this link, enter any details, or download anything from it.';
  } else if (params.aiResult.verdict === 'DANGEROUS' || params.ruleResult.isSeverePattern) {
    status = 'DANGEROUS';
    threatName =
      (params.aiResult.available && params.aiResult.threatName) ||
      params.ruleResult.detectedScamTypes[0] ||
      'High-Severity Cyber Threat';
    detectionReason =
      (params.aiResult.available && params.aiResult.plainExplanation) ||
      params.ruleResult.warningSigns[0] ||
      'Strong fraud, credential-theft, or phishing indicators were detected.';
    primarySafetyAction =
      'Do not click links, share OTP/PIN, or transfer money. Block the sender immediately.';
  } else if (anyThreatIndicator) {
    // Even a small detected threat indicator MUST trigger at least WARNING (never SAFE)
    status = 'WARNING';
    threatName =
      params.ruleResult.detectedScamTypes[0] ||
      (params.aiResult.available && params.aiResult.verdict !== 'SAFE'
        ? params.aiResult.threatName
        : 'Suspicious Indicators Detected');
    detectionReason =
      params.aiResult.plainExplanation && params.aiResult.verdict !== 'SAFE'
        ? params.aiResult.plainExplanation
        : params.ruleResult.warningSigns[0] ||
          params.intelResult.warningSigns[0] ||
          'Suspicious indicators were found in the submitted content.';
    primarySafetyAction =
      'Pause and verify independently through an official app or website before taking action.';
  } else if (!hasReadableContent && !params.submittedUrl) {
    status = 'INCONCLUSIVE';
    threatName = 'Insufficient Content';
    inconclusiveReason =
      'Not enough readable text could be extracted, and visual AI verification was unavailable.';
    detectionReason = inconclusiveReason;
    primarySafetyAction = 'Upload a clearer image or paste the suspicious text directly and try again.';
  } else if (hasUrlToCheck && !safeBrowsingCompleted && !virusTotalCompleted) {
    // Never classify unverified URLs as SAFE if neither Safe Browsing nor VirusTotal completed
    status = 'INCONCLUSIVE';
    threatName = 'Verification Incomplete';
    inconclusiveReason =
      'Google Safe Browsing and VirusTotal could not complete the scan (API keys unset or unreachable). Cannot mark this link as SAFE.';
    detectionReason = inconclusiveReason;
    primarySafetyAction = 'Do not open unverified links. Try again later or verify via SafeLink AI.';
  } else if ((params.inputMethod === 'text' || params.inputMethod === 'screenshot') && !aiCompleted) {
    status = 'INCONCLUSIVE';
    threatName = 'AI Scan Incomplete';
    inconclusiveReason =
      'AI threat analysis could not finish or is unavailable. Local rules saw no known pattern, so this result is INCONCLUSIVE instead of SAFE.';
    detectionReason = inconclusiveReason;
    primarySafetyAction = 'Please try again shortly and stay cautious with unexpected messages.';
  } else {
    status = 'SAFE';
    threatName = 'No Known Threat Detected';
    detectionReason =
      params.aiResult.plainExplanation ||
      'No known threats or suspicious indicators were detected by the completed security checks.';
    primarySafetyAction =
      'Stay alert: even when no known threats are found, never share OTPs or banking PINs.';
  }

  const detectedScamTypes = Array.from(
    new Set([...params.ruleResult.detectedScamTypes, ...params.aiResult.detectedScamTypes])
  );

  const warningSigns = Array.from(
    new Set([
      ...params.ruleResult.warningSigns,
      ...params.aiResult.tacticsDetected,
      ...params.urlResult.warningSigns,
      ...params.intelResult.warningSigns,
    ])
  );

  const suspiciousParts = Array.from(
    new Set([
      ...params.aiResult.suspiciousParts,
      ...params.ruleResult.extractedUrls.map((u) => `Link indicator: ${u}`),
    ])
  );

  const unverifiedWebsiteWarning = hasUrlToCheck
    ? 'Do not visit unverified websites directly. Always confirm the official domain spelling before entering any information.'
    : undefined;

  const whatToAvoid =
    params.aiResult.whatToAvoid.length > 0
      ? params.aiResult.whatToAvoid
      : [
          'Avoid clicking links or calling numbers inside unsolicited messages.',
          'Avoid sharing OTPs, PINs, passwords, or remote-access codes.',
          'Avoid sending money under urgency or prize claims.',
        ];

  const recommendedActions = Array.from(
    new Set([
      primarySafetyAction,
      ...params.aiResult.recommendedActions,
      ...DEFAULT_SAFETY_ACTIONS,
    ])
  ).slice(0, 6);

  return {
    analysisId: crypto.randomUUID(),
    analyzedAt: new Date().toISOString(),
    categoryId: params.categoryId,
    categoryName: params.categoryName,
    inputMethod: params.inputMethod,
    submittedPreview: params.submittedPreview.slice(0, 320),
    submittedUrl: params.submittedUrl,
    extractedText: params.extractedText,
    ocrEngineUsed: params.ocrEngineUsed,
    status,
    threatName,
    detectionReason,
    primarySafetyAction,
    detectedScamTypes,
    unverifiedWebsiteWarning,
    inconclusiveReason,
    detectedWarningSigns: warningSigns,
    serviceResults: services,
    explanation: {
      summary: detectionReason,
      suspiciousParts,
      whatToAvoid,
    },
    recommendedActions,
  };
}
