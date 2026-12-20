import { GoogleGenAI } from '@google/genai';
import { createWorker } from 'tesseract.js';
import { env } from '../config/env';
import { ServiceReport } from '../../src/types/cyber';

export interface OcrExtractionResult {
  extractedText: string;
  engineUsed: string;
  report: ServiceReport;
}

const OCR_TIMEOUT_MS = 18000;

async function runGeminiVisionOcr(buffer: Buffer, mimeType: string): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    system_instruction:
      'You are a precise OCR transcription engine. Extract all readable text, URLs, phone numbers, UPI IDs, and message content shown in the screenshot verbatim. Return ONLY the extracted text with no commentary or markdown fences. If no readable text exists, return an empty string.',
    input: [
      {
        type: 'image',
        mime_type: mimeType,
        data: buffer.toString('base64'),
      },
      {
        type: 'text',
        text: 'Transcribe every visible word, link, sender header, and number from this screenshot accurately.',
      },
    ],
    generation_config: { thinking_level: 'low' },
    store: false,
  });

  return (interaction.output_text || '').trim();
}

async function runTesseractOcr(buffer: Buffer): Promise<string> {
  const worker = await createWorker('eng');
  try {
    const resultPromise = worker.recognize(buffer);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Tesseract OCR timed out')), OCR_TIMEOUT_MS)
    );
    const result = await Promise.race([resultPromise, timeoutPromise]);
    return (result.data?.text || '').trim();
  } finally {
    await worker.terminate().catch(() => undefined);
  }
}

export async function extractTextFromScreenshot(
  buffer: Buffer,
  mimeType: string
): Promise<OcrExtractionResult> {
  const start = Date.now();

  // Try Tesseract OCR first if available locally, or Gemini Vision OCR for high-accuracy screenshot text extraction
  let tesseractText = '';
  let geminiText = '';
  const errors: string[] = [];

  if (env.geminiApiKey) {
    try {
      geminiText = await runGeminiVisionOcr(buffer, mimeType);
      if (geminiText.length > 0) {
        return {
          extractedText: geminiText,
          engineUsed: 'Gemini Multimodal OCR',
          report: {
            id: 'ocr_service',
            name: 'Screenshot OCR Extraction',
            category: 'ocr',
            status: 'completed',
            sourceType: 'ai_model',
            latencyMs: Date.now() - start,
            summary: `Extracted ${geminiText.length} characters from screenshot via Gemini Multimodal OCR.`,
            findings: [
              'Screenshot text was extracted in memory without saving the image to disk.',
              `Extracted ${geminiText.split(/\s+/).filter(Boolean).length} word(s) for threat analysis.`,
            ],
          },
        };
      }
    } catch (err) {
      errors.push(`Gemini OCR: ${(err as Error).message}`);
    }
  }

  try {
    tesseractText = await runTesseractOcr(buffer);
    if (tesseractText.length > 0) {
      return {
        extractedText: tesseractText,
        engineUsed: 'Tesseract OCR',
        report: {
          id: 'ocr_service',
          name: 'Screenshot OCR Extraction',
          category: 'ocr',
          status: 'completed',
          sourceType: 'local_engine',
          latencyMs: Date.now() - start,
          summary: `Extracted ${tesseractText.length} characters from screenshot via Tesseract OCR.`,
          findings: [
            'Screenshot processed locally in memory with Tesseract OCR.',
            `Extracted ${tesseractText.split(/\s+/).filter(Boolean).length} word(s).`,
          ],
        },
      };
    }
  } catch (err) {
    errors.push(`Tesseract OCR: ${(err as Error).message}`);
  }

  if (errors.length > 0) {
    return {
      extractedText: '',
      engineUsed: 'None',
      report: {
        id: 'ocr_service',
        name: 'Screenshot OCR Extraction',
        category: 'ocr',
        status: 'error',
        sourceType: 'local_engine',
        latencyMs: Date.now() - start,
        summary: 'Unable to extract readable text from the uploaded screenshot.',
        findings: ['OCR extraction failed or could not detect legible text in the uploaded image.'],
        errorMessage: errors.join(' | '),
      },
    };
  }

  return {
    extractedText: '',
    engineUsed: 'Tesseract / Multimodal OCR',
    report: {
      id: 'ocr_service',
      name: 'Screenshot OCR Extraction',
      category: 'ocr',
      status: 'completed',
      sourceType: 'local_engine',
      latencyMs: Date.now() - start,
      summary: 'OCR completed, but no readable text was detected in the screenshot.',
      findings: ['Ensure the screenshot clearly displays the message text and try pasting text directly if blurred.'],
    },
  };
}
