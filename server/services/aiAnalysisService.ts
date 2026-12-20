import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';
import { InputMethod, ServiceReport } from '../../src/types/cyber';

export interface AiAnalysisOutput {
  available: boolean;
  verdict: 'SAFE' | 'WARNING' | 'DANGEROUS' | 'INCONCLUSIVE';
  threatName: string;
  detectedScamTypes: string[];
  tacticsDetected: string[];
  suspiciousParts: string[];
  plainExplanation: string;
  whatToAvoid: string[];
  recommendedActions: string[];
  report: ServiceReport;
}

const AI_TIMEOUT_MS = 12000;

export async function analyzeWithAi(params: {
  content: string;
  categoryName: string;
  inputMethod: InputMethod;
  imageBuffer?: Buffer;
  imageMimeType?: string;
}): Promise<AiAnalysisOutput> {
  const start = Date.now();

  if (!env.geminiApiKey || env.geminiApiKey === 'MY_GEMINI_API_KEY') {
    return {
      available: false,
      verdict: 'INCONCLUSIVE',
      threatName: 'AI Check Unavailable',
      detectedScamTypes: [],
      tacticsDetected: [],
      suspiciousParts: [],
      plainExplanation: '',
      whatToAvoid: [],
      recommendedActions: [],
      report: {
        id: 'ai_nlp',
        name: 'AI Threat Analysis',
        category: 'ai',
        status: 'unavailable',
        sourceType: 'ai_model',
        latencyMs: Date.now() - start,
        summary: 'AI analysis unavailable because GEMINI_API_KEY is not configured.',
        findings: ['Configure GEMINI_API_KEY in server secrets to enable AI threat detection.'],
        errorMessage: 'GEMINI_API_KEY missing or unconfigured',
      },
    };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey: env.geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const textPrompt = [
      `Selected Category: ${params.categoryName}`,
      `Scan Mode: ${params.inputMethod}`,
      'Check explicitly for: Fake job offers, Lottery scams, Banking fraud, OTP scams, UPI payment scams, Phishing / fake login pages, Fake customer-care messages, Suspicious payment requests, and Malicious domains.',
      params.content.trim()
        ? `\nSubmitted Content:\n---\n${params.content.slice(0, 4000)}\n---`
        : '\nInspect the attached screenshot visually for fraud, phishing, fake payment requests, or scam messages.',
      'Strict rules: NEVER return percentages. Output verdict as strictly one of SAFE (no observable threat indicators), WARNING (any suspicious cue or uncertain intent), or DANGEROUS (clear overt scam/phishing/fraud attack). Even a small suspicious indicator MUST be WARNING.',
    ].join('\n');

    const inputContent =
      params.imageBuffer && params.imageMimeType
        ? [
            {
              type: 'image' as const,
              mime_type: params.imageMimeType,
              data: params.imageBuffer.toString('base64'),
            },
            {
              type: 'text' as const,
              text: textPrompt,
            },
          ]
        : textPrompt;

    const callPromise = ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a strict cybersecurity threat analyst for Cyber Suraksha. Never output risk percentages or numeric scores. Return only SAFE, WARNING, or DANGEROUS based strictly on observable evidence.',
      input: inputContent,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: {
              type: 'string',
              enum: ['SAFE', 'WARNING', 'DANGEROUS'],
              description: 'Strict classification with no percentages.',
            },
            threatName: {
              type: 'string',
              description: 'Short threat label such as "OTP Scam", "Fake Job Offer", "Phishing Website", or "No Known Threat".',
            },
            detectedScamTypes: {
              type: 'array',
              items: { type: 'string' },
            },
            tacticsDetected: {
              type: 'array',
              items: { type: 'string' },
            },
            suspiciousParts: {
              type: 'array',
              items: { type: 'string' },
            },
            plainExplanation: {
              type: 'string',
              description: 'Clear 1-2 sentence explanation with no percentages.',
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
            'verdict',
            'threatName',
            'detectedScamTypes',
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
      setTimeout(() => reject(new Error('AI analysis timed out')), AI_TIMEOUT_MS)
    );

    const interaction = await Promise.race([callPromise, timeoutPromise]);
    const rawJson = interaction.output_text?.trim();
    if (!rawJson) throw new Error('Empty AI response');

    const parsed = JSON.parse(rawJson) as {
      verdict: 'SAFE' | 'WARNING' | 'DANGEROUS';
      threatName: string;
      detectedScamTypes: string[];
      tacticsDetected: string[];
      suspiciousParts: string[];
      plainExplanation: string;
      whatToAvoid: string[];
      recommendedActions: string[];
    };

    const verdict =
      parsed.verdict === 'DANGEROUS' || parsed.verdict === 'WARNING' || parsed.verdict === 'SAFE'
        ? parsed.verdict
        : 'INCONCLUSIVE';
    const scamTypes = Array.isArray(parsed.detectedScamTypes) ? parsed.detectedScamTypes.filter(Boolean).slice(0, 6) : [];
    const tactics = Array.isArray(parsed.tacticsDetected) ? parsed.tacticsDetected.filter(Boolean).slice(0, 6) : [];

    // Enforce strict policy: if any tactic or scam type exists, never leave verdict as SAFE
    const strictVerdict =
      verdict === 'SAFE' && (scamTypes.length > 0 || tactics.length > 0) ? 'WARNING' : verdict;

    return {
      available: true,
      verdict: strictVerdict,
      threatName: String(parsed.threatName || (strictVerdict === 'SAFE' ? 'No Known Threat' : 'Suspicious Content')).slice(0, 120),
      detectedScamTypes: scamTypes,
      tacticsDetected: tactics,
      suspiciousParts: Array.isArray(parsed.suspiciousParts) ? parsed.suspiciousParts.slice(0, 6) : [],
      plainExplanation: String(parsed.plainExplanation || ''),
      whatToAvoid: Array.isArray(parsed.whatToAvoid) ? parsed.whatToAvoid.slice(0, 5) : [],
      recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions.slice(0, 5) : [],
      report: {
        id: 'ai_nlp',
        name: params.imageBuffer ? 'AI Image & Text Analysis' : 'AI Text Analysis',
        category: 'ai',
        status: 'completed',
        sourceType: 'ai_model',
        latencyMs: Date.now() - start,
        summary:
          strictVerdict === 'SAFE'
            ? 'AI review found no suspicious indicators or fraud tactics.'
            : `AI classified content as ${strictVerdict}: ${parsed.threatName || 'Suspicious indicator found'}.`,
        findings:
          tactics.length > 0
            ? tactics
            : ['Semantic review completed without overt scam indicators.'],
      },
    };
  } catch (err) {
    return {
      available: false,
      verdict: 'INCONCLUSIVE',
      threatName: 'AI Scan Incomplete',
      detectedScamTypes: [],
      tacticsDetected: [],
      suspiciousParts: [],
      plainExplanation: '',
      whatToAvoid: [],
      recommendedActions: [],
      report: {
        id: 'ai_nlp',
        name: params.imageBuffer ? 'AI Image & Text Analysis' : 'AI Text Analysis',
        category: 'ai',
        status: 'error',
        sourceType: 'ai_model',
        latencyMs: Date.now() - start,
        summary: 'AI analysis timed out or failed; result cannot be marked SAFE.',
        findings: ['Could not complete AI threat analysis within timeout window.'],
        errorMessage: (err as Error).message,
      },
    };
  }
}
