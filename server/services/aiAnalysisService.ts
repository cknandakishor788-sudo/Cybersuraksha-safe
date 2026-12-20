import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';
import { InputMethod, ServiceReport } from '../../src/types/cyber';

export interface AiAnalysisOutput {
  available: boolean;
  scamLikelihoodScore: number;
  isSuspicious: boolean;
  tacticsDetected: string[];
  suspiciousParts: string[];
  plainExplanation: string;
  whatToAvoid: string[];
  recommendedActions: string[];
  report: ServiceReport;
}

const AI_TIMEOUT_MS = 18000;

export async function analyzeWithAi(params: {
  content: string;
  categoryName: string;
  inputMethod: InputMethod;
}): Promise<AiAnalysisOutput> {
  const start = Date.now();

  if (!env.geminiApiKey || env.geminiApiKey === 'MY_GEMINI_API_KEY') {
    return {
      available: false,
      scamLikelihoodScore: 0,
      isSuspicious: false,
      tacticsDetected: [],
      suspiciousParts: [],
      plainExplanation: '',
      whatToAvoid: [],
      recommendedActions: [],
      report: {
        id: 'ai_nlp',
        name: 'AI / NLP Threat Analysis',
        category: 'ai',
        status: 'unavailable',
        sourceType: 'ai_model',
        latencyMs: Date.now() - start,
        summary: 'AI NLP analysis unavailable because GEMINI_API_KEY is not configured on the server.',
        findings: ['Configure GEMINI_API_KEY in server secrets to enable contextual AI scam intent analysis.'],
        errorMessage: 'GEMINI_API_KEY missing or unconfigured',
      },
    };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const prompt = [
      `Selected Cybercrime Category: ${params.categoryName}`,
      `Submission Type: ${params.inputMethod}`,
      'Content to evaluate:',
      '---',
      params.content.slice(0, 4000),
      '---',
      'Analyze this content objectively for cybercrime indicators (scam intent, urgency, impersonation, OTP/PIN solicitation, financial deception, or deceptive URL patterns). Do not exaggerate benign messages, and clearly explain why any part is risky or inconclusive.',
    ].join('\n');

    const callPromise = ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a cybersecurity awareness analyst for Cyber Suraksha. Provide objective, beginner-friendly JSON assessments. Never claim absolute certainty; explain observable indicators accurately.',
      input: prompt,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            scamLikelihoodScore: {
              type: 'integer',
              description: 'Estimated risk score from 0 to 100 based strictly on observable threat indicators.',
            },
            isSuspicious: { type: 'boolean' },
            tacticsDetected: {
              type: 'array',
              items: { type: 'string' },
              description: 'Short labels of psychological or technical tactics observed.',
            },
            suspiciousParts: {
              type: 'array',
              items: { type: 'string' },
              description: 'Specific phrases, links, or demands from the content that raise concern.',
            },
            plainExplanation: {
              type: 'string',
              description: 'Clear 2-3 sentence explanation written for a non-technical user.',
            },
            whatToAvoid: {
              type: 'array',
              items: { type: 'string' },
            },
            recommendedActions: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: [
            'scamLikelihoodScore',
            'isSuspicious',
            'tacticsDetected',
            'suspiciousParts',
            'plainExplanation',
            'whatToAvoid',
            'recommendedActions',
          ],
        },
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('AI analysis request timed out')), AI_TIMEOUT_MS)
    );

    const interaction = await Promise.race([callPromise, timeoutPromise]);
    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      throw new Error('Empty JSON output returned by AI model');
    }

    const parsed = JSON.parse(rawJson) as {
      scamLikelihoodScore: number;
      isSuspicious: boolean;
      tacticsDetected: string[];
      suspiciousParts: string[];
      plainExplanation: string;
      whatToAvoid: string[];
      recommendedActions: string[];
    };

    const boundedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.scamLikelihoodScore) || 0)));

    return {
      available: true,
      scamLikelihoodScore: boundedScore,
      isSuspicious: Boolean(parsed.isSuspicious),
      tacticsDetected: Array.isArray(parsed.tacticsDetected) ? parsed.tacticsDetected.slice(0, 6) : [],
      suspiciousParts: Array.isArray(parsed.suspiciousParts) ? parsed.suspiciousParts.slice(0, 6) : [],
      plainExplanation: String(parsed.plainExplanation || ''),
      whatToAvoid: Array.isArray(parsed.whatToAvoid) ? parsed.whatToAvoid.slice(0, 5) : [],
      recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions.slice(0, 5) : [],
      report: {
        id: 'ai_nlp',
        name: 'AI / NLP Threat Analysis',
        category: 'ai',
        status: 'completed',
        sourceType: 'ai_model',
        latencyMs: Date.now() - start,
        summary: parsed.isSuspicious
          ? `AI detected ${parsed.tacticsDetected?.length || 1} social-engineering or threat indicator(s).`
          : 'AI found limited or no overt scam manipulation in the submitted text.',
        findings:
          parsed.tacticsDetected?.length > 0
            ? parsed.tacticsDetected
            : ['Contextual semantic review completed without high-risk manipulation signals.'],
      },
    };
  } catch (err) {
    const message = (err as Error).message || 'AI request failed';
    return {
      available: false,
      scamLikelihoodScore: 0,
      isSuspicious: false,
      tacticsDetected: [],
      suspiciousParts: [],
      plainExplanation: '',
      whatToAvoid: [],
      recommendedActions: [],
      report: {
        id: 'ai_nlp',
        name: 'AI / NLP Threat Analysis',
        category: 'ai',
        status: 'error',
        sourceType: 'ai_model',
        latencyMs: Date.now() - start,
        summary: 'AI analysis service encountered an error; rule-based results remain active.',
        findings: ['Upstream AI analysis did not complete; relying on deterministic rule checks.'],
        errorMessage: message,
      },
    };
  }
}
