export type InputMethod = 'screenshot' | 'text' | 'url';

export type RiskLevel = 'HIGH RISK' | 'MEDIUM RISK' | 'LOW RISK' | 'INCONCLUSIVE';

export type ServiceStatus = 'completed' | 'unavailable' | 'skipped' | 'error';

export interface CyberCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  recommendedInput: InputMethod;
  riskTag: string;
}

export interface CyberExample {
  categoryId: string;
  categoryName: string;
  simulationNotice: string;
  sampleMessage: string;
  sampleUrl?: string;
  whyCriminalsUseIt: string;
  warningSigns: string[];
  howToStaySafe: string[];
}

export interface ServiceReport {
  id: string;
  name: string;
  category: 'ocr' | 'ai' | 'url_reputation' | 'threat_intel' | 'rule_engine';
  status: ServiceStatus;
  summary: string;
  findings: string[];
  sourceType: 'external_api' | 'ai_model' | 'local_engine';
  latencyMs?: number;
  errorMessage?: string;
}

export interface ThreatAnalysisReport {
  analysisId: string;
  analyzedAt: string;
  categoryId: string;
  categoryName: string;
  inputMethod: InputMethod;
  submittedPreview: string;
  extractedText?: string;
  ocrEngineUsed?: string;
  overallRiskLevel: RiskLevel;
  riskScore: number;
  scoreDisclaimer: string;
  detectedWarningSigns: string[];
  serviceResults: ServiceReport[];
  explanation: {
    summary: string;
    suspiciousParts: string[];
    whatToAvoid: string[];
  };
  recommendedActions: string[];
}

export interface PlatformStats {
  totalAnalyses: number;
  supportedCategories: number;
  integratedServices: number;
  riskDistribution: {
    high: number;
    medium: number;
    low: number;
    inconclusive: number;
  };
  recentAnonymizedScans: Array<{
    id: string;
    categoryName: string;
    inputMethod: InputMethod;
    riskLevel: RiskLevel;
    riskScore: number;
    analyzedAt: string;
  }>;
  databaseMode: 'mongodb' | 'local_file';
}

export interface QuizQuestion {
  id: string;
  question: string;
  scenario: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  category: string;
}

export interface AdminConfigStatus {
  geminiConfigured: boolean;
  safeBrowsingConfigured: boolean;
  virusTotalConfigured: boolean;
  mongodbConfigured: boolean;
  databaseMode: 'mongodb' | 'local_file';
  ocrEngine: string;
}
