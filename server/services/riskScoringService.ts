import crypto from 'crypto';
import {
  InputMethod,
  RiskLevel,
  ServiceReport,
  ThreatAnalysisReport,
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
  'If you lost money or suspect active cyber fraud in India, call helpline 1930 immediately and report on https://cybercrime.gov.in/.',
];

export function buildFinalRiskReport(params: {
  categoryId: string;
  categoryName: string;
  inputMethod: InputMethod;
  submittedPreview: string;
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

  const ruleScore = params.ruleResult.scoreContribution;
  const aiScore = params.aiResult.available ? params.aiResult.scamLikelihoodScore : null;
  const externalMax = Math.max(params.urlResult.scoreContribution, params.intelResult.scoreContribution);

  let combinedScore = 0;
  if (aiScore !== null) {
    combinedScore = Math.round(ruleScore * 0.45 + aiScore * 0.55);
  } else {
    combinedScore = ruleScore;
  }
  if (externalMax > combinedScore) {
    combinedScore = Math.round(combinedScore * 0.4 + externalMax * 0.6);
  }
  combinedScore = Math.max(0, Math.min(100, combinedScore));

  const hasEnoughContent =
    (params.extractedText || params.submittedPreview).trim().length >= 8 &&
    !(params.ocrReport && params.ocrReport.status !== 'completed' && !params.extractedText);

  let overallRiskLevel: RiskLevel;
  if (!hasEnoughContent) {
    overallRiskLevel = 'INCONCLUSIVE';
    combinedScore = 0;
  } else if (combinedScore >= 65) {
    overallRiskLevel = 'HIGH RISK';
  } else if (combinedScore >= 30) {
    overallRiskLevel = 'MEDIUM RISK';
  } else if (!params.aiResult.available && params.inputMethod === 'url' && params.urlResult.report.status !== 'completed') {
    overallRiskLevel = 'INCONCLUSIVE';
  } else {
    overallRiskLevel = 'LOW RISK';
  }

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

  let summaryExplanation = '';
  if (!hasEnoughContent) {
    summaryExplanation =
      'Insufficient readable text was available to complete a reliable threat assessment. Try pasting the suspicious text directly or uploading a sharper screenshot.';
  } else if (params.aiResult.available && params.aiResult.plainExplanation) {
    summaryExplanation = params.aiResult.plainExplanation;
  } else if (overallRiskLevel === 'HIGH RISK') {
    summaryExplanation =
      'Multiple cybersecurity rule checks flagged strong fraud patterns such as credential requests, urgent threats, upfront fees, or suspicious link structures.';
  } else if (overallRiskLevel === 'MEDIUM RISK') {
    summaryExplanation =
      'Some warning indicators were detected. Treat this content cautiously and verify the sender through official channels before taking any action.';
  } else if (overallRiskLevel === 'INCONCLUSIVE') {
    summaryExplanation =
      'External URL reputation services were unavailable and automated rules could not definitively verify this target. Verify the domain independently before trusting it.';
  } else {
    summaryExplanation =
      'Automated checks did not detect common scam indicators, though clean automated checks never guarantee complete safety. Always verify unexpected requests independently.';
  }

  const whatToAvoid =
    params.aiResult.whatToAvoid.length > 0
      ? params.aiResult.whatToAvoid
      : [
          'Avoid clicking links or calling phone numbers listed inside unsolicited messages.',
          'Avoid sharing OTPs, PINs, passwords, or remote-access codes.',
          'Avoid making rushed payments under artificial deadlines.',
        ];

  const recommendedActions =
    params.aiResult.recommendedActions.length > 0
      ? Array.from(new Set([...params.aiResult.recommendedActions, DEFAULT_SAFETY_ACTIONS[4]]))
      : DEFAULT_SAFETY_ACTIONS;

  return {
    analysisId: crypto.randomUUID(),
    analyzedAt: new Date().toISOString(),
    categoryId: params.categoryId,
    categoryName: params.categoryName,
    inputMethod: params.inputMethod,
    submittedPreview: params.submittedPreview.slice(0, 320),
    extractedText: params.extractedText,
    ocrEngineUsed: params.ocrEngineUsed,
    overallRiskLevel,
    riskScore: combinedScore,
    scoreDisclaimer:
      'This is an estimated risk score combining available rule-based checks, AI analysis, and configured threat feeds — not a mathematical guarantee of safety or fraud.',
    detectedWarningSigns: warningSigns,
    serviceResults: services,
    explanation: {
      summary: summaryExplanation,
      suspiciousParts,
      whatToAvoid,
    },
    recommendedActions,
  };
}
