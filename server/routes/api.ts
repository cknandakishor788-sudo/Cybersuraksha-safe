import express from 'express';
import multer from 'multer';
import { env } from '../config/env';
import {
  addQuizQuestion,
  claimAdminCredentialOnce,
  createCategory,
  deleteCategory,
  deleteQuizQuestion,
  getAdminCredential,
  getCategories,
  getDatabaseMode,
  getExamples,
  getPlatformStats,
  getQuizQuestions,
  recordAnonymizedScan,
  updateCategory,
  upsertExample,
} from '../db/database';
import {
  adminAuthLimiter,
  analysisApiLimiter,
  generalApiLimiter,
  hashPasswordScrypt,
  issueAdminToken,
  requireAdminAuth,
  sanitizeTextInput,
  verifyImageMagicBytes,
  verifyPasswordScrypt,
  verifyPlainPasscodeTimingSafe,
} from '../middleware/security';
import { extractTextFromScreenshot } from '../services/ocrService';
import { extractUrlsFromText, runRuleDetection } from '../services/ruleDetectionService';
import { analyzeWithAi } from '../services/aiAnalysisService';
import { checkUrlReputation, validateExternalUrl } from '../services/urlReputationService';
import { checkThreatIntelligence } from '../services/threatIntelligenceService';
import { buildFinalRiskReport } from '../services/riskScoringService';
import { CyberCategory, CyberExample, QuizQuestion } from '../../src/types/cyber';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype === 'image/png' || file.mimetype === 'image/jpeg' || file.mimetype === 'image/jpg') {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, and JPEG screenshots are accepted.'));
    }
  },
});

export function createApiRouter(): express.Router {
  const router = express.Router();
  router.use(generalApiLimiter);

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      databaseMode: getDatabaseMode(),
      services: {
        ocr: env.geminiApiKey ? 'Gemini Multimodal + Tesseract OCR' : 'Tesseract OCR',
        aiNlp: Boolean(env.geminiApiKey && env.geminiApiKey !== 'MY_GEMINI_API_KEY'),
        urlReputation: Boolean(env.safeBrowsingApiKey),
        threatIntelligence: Boolean(env.virusTotalApiKey),
        ruleEngine: true,
      },
    });
  });

  router.get('/stats', async (_req, res) => {
    try {
      const stats = await getPlatformStats();
      res.json(stats);
    } catch {
      res.status(500).json({ error: 'Unable to load platform statistics.' });
    }
  });

  router.get('/categories', async (_req, res) => {
    try {
      const categories = await getCategories();
      res.json({ categories });
    } catch {
      res.status(500).json({ error: 'Unable to load cybercrime categories.' });
    }
  });

  router.get('/examples', async (req, res) => {
    try {
      const examples = await getExamples();
      const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : '';
      if (categoryId) {
        const match = examples.find((e) => e.categoryId === categoryId);
        if (!match) {
          res.status(404).json({ error: 'Educational example not found for this category.' });
          return;
        }
        res.json({ example: match });
        return;
      }
      res.json({ examples });
    } catch {
      res.status(500).json({ error: 'Unable to load educational examples.' });
    }
  });

  router.get('/quiz/questions', async (_req, res) => {
    try {
      const questions = await getQuizQuestions();
      // Return quiz questions without exposing internal DB metadata
      res.json({ questions });
    } catch {
      res.status(500).json({ error: 'Unable to load quiz questions.' });
    }
  });

  router.post('/quiz/submit', async (req, res) => {
    try {
      const answers = req.body?.answers;
      if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
        res.status(400).json({ error: 'Answers object is required.' });
        return;
      }
      const questions = await getQuizQuestions();
      let correctCount = 0;
      const breakdown = questions.map((q) => {
        const selected = typeof answers[q.id] === 'number' ? answers[q.id] : -1;
        const isCorrect = selected === q.correctIndex;
        if (isCorrect) correctCount += 1;
        return {
          questionId: q.id,
          selectedIndex: selected,
          correctIndex: q.correctIndex,
          isCorrect,
          explanation: q.explanation,
        };
      });

      res.json({
        total: questions.length,
        correct: correctCount,
        percentage: questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0,
        breakdown,
      });
    } catch {
      res.status(500).json({ error: 'Failed to grade quiz submission.' });
    }
  });

  // --- ANALYSIS ENDPOINTS ---

  router.post('/analyze/text', analysisApiLimiter, async (req, res) => {
    try {
      const text = sanitizeTextInput(req.body?.text, 5000);
      const categoryId = sanitizeTextInput(req.body?.categoryId || 'phishing', 64);
      if (text.length < 5) {
        res.status(400).json({ error: 'Please paste at least 5 characters of suspicious text to analyze.' });
        return;
      }

      const categories = await getCategories();
      const category = categories.find((c) => c.id === categoryId);
      const categoryName = category?.name || 'General Cyber Threat';

      const ruleResult = runRuleDetection(text, categoryId);
      const [aiResult, urlResult, intelResult] = await Promise.all([
        analyzeWithAi({ content: text, categoryName, inputMethod: 'text' }),
        checkUrlReputation(ruleResult.extractedUrls),
        checkThreatIntelligence(ruleResult.extractedUrls),
      ]);

      const report = buildFinalRiskReport({
        categoryId,
        categoryName,
        inputMethod: 'text',
        submittedPreview: text,
        ruleResult,
        aiResult,
        urlResult,
        intelResult,
      });

      await recordAnonymizedScan({
        categoryId,
        categoryName,
        inputMethod: 'text',
        riskLevel: report.overallRiskLevel,
        riskScore: report.riskScore,
        servicesUsed: report.serviceResults.filter((s) => s.status === 'completed').map((s) => s.name),
      });

      res.json({ report });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to analyze text submission.' });
    }
  });

  router.post('/analyze/url', analysisApiLimiter, async (req, res) => {
    try {
      const rawUrl = sanitizeTextInput(req.body?.url, 2048);
      const categoryId = sanitizeTextInput(req.body?.categoryId || 'malicious-links', 64);
      const validation = validateExternalUrl(rawUrl);
      if (!validation.valid || !validation.normalizedUrl) {
        res.status(400).json({ error: validation.reason || 'Invalid URL provided.' });
        return;
      }

      const categories = await getCategories();
      const category = categories.find((c) => c.id === categoryId);
      const categoryName = category?.name || 'Malicious Links and Websites';
      const targetUrl = validation.normalizedUrl;

      const ruleResult = runRuleDetection(targetUrl, categoryId);
      const urls = ruleResult.extractedUrls.length > 0 ? ruleResult.extractedUrls : [targetUrl];

      const [aiResult, urlResult, intelResult] = await Promise.all([
        analyzeWithAi({
          content: `Evaluate this submitted URL for phishing or deceptive patterns (do not fetch it): ${targetUrl}`,
          categoryName,
          inputMethod: 'url',
        }),
        checkUrlReputation(urls),
        checkThreatIntelligence(urls),
      ]);

      const report = buildFinalRiskReport({
        categoryId,
        categoryName,
        inputMethod: 'url',
        submittedPreview: targetUrl,
        ruleResult,
        aiResult,
        urlResult,
        intelResult,
      });

      await recordAnonymizedScan({
        categoryId,
        categoryName,
        inputMethod: 'url',
        riskLevel: report.overallRiskLevel,
        riskScore: report.riskScore,
        servicesUsed: report.serviceResults.filter((s) => s.status === 'completed').map((s) => s.name),
      });

      res.json({ report });
    } catch (err) {
      res.status(500).json({ error: (err as Error).message || 'Failed to analyze URL submission.' });
    }
  });

  router.post(
    '/analyze/image',
    analysisApiLimiter,
    (req, res, next) => {
      upload.single('screenshot')(req, res, (err) => {
        if (err) {
          res.status(400).json({ error: err.message || 'Invalid screenshot file upload.' });
          return;
        }
        next();
      });
    },
    async (req, res) => {
      try {
        const file = req.file;
        if (!file || !file.buffer) {
          res.status(400).json({ error: 'Please upload a PNG or JPG screenshot image.' });
          return;
        }

        if (!verifyImageMagicBytes(file.buffer, file.mimetype)) {
          res.status(400).json({ error: 'Uploaded file failed image signature verification. Only valid PNG/JPG files are allowed.' });
          return;
        }

        const categoryId = sanitizeTextInput(req.body?.categoryId || 'phishing', 64);
        const categories = await getCategories();
        const category = categories.find((c) => c.id === categoryId);
        const categoryName = category?.name || 'Screenshot Threat Analysis';

        const ocrResult = await extractTextFromScreenshot(file.buffer, file.mimetype);
        const textToAnalyze = ocrResult.extractedText;

        const ruleResult = runRuleDetection(textToAnalyze, categoryId);
        const extractedUrls = extractUrlsFromText(textToAnalyze);

        const [aiResult, urlResult, intelResult] = await Promise.all([
          textToAnalyze.length >= 6
            ? analyzeWithAi({ content: textToAnalyze, categoryName, inputMethod: 'screenshot' })
            : Promise.resolve({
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
                  category: 'ai' as const,
                  status: 'skipped' as const,
                  sourceType: 'ai_model' as const,
                  summary: 'Skipped AI text analysis because OCR did not extract enough readable text.',
                  findings: ['Upload a clearer screenshot or paste the suspicious text directly.'],
                },
              }),
          checkUrlReputation(extractedUrls),
          checkThreatIntelligence(extractedUrls),
        ]);

        const report = buildFinalRiskReport({
          categoryId,
          categoryName,
          inputMethod: 'screenshot',
          submittedPreview: `Screenshot (${file.mimetype}, ${Math.round(file.size / 1024)} KB)`,
          extractedText: textToAnalyze,
          ocrEngineUsed: ocrResult.engineUsed,
          ocrReport: ocrResult.report,
          ruleResult,
          aiResult,
          urlResult,
          intelResult,
        });

        await recordAnonymizedScan({
          categoryId,
          categoryName,
          inputMethod: 'screenshot',
          riskLevel: report.overallRiskLevel,
          riskScore: report.riskScore,
          servicesUsed: report.serviceResults.filter((s) => s.status === 'completed').map((s) => s.name),
        });

        res.json({ report });
      } catch (err) {
        res.status(500).json({ error: (err as Error).message || 'Failed to analyze uploaded screenshot.' });
      }
    }
  );

  // --- ADMIN AUTH & MANAGEMENT ROUTES ---

  router.get('/admin/auth-status', async (_req, res) => {
    const envConfigured = Boolean(env.adminPasscode);
    const claimed = await getAdminCredential();
    res.json({
      configured: envConfigured || Boolean(claimed),
      requiresFirstRunClaim: !envConfigured && !claimed,
    });
  });

  router.post('/admin/claim', adminAuthLimiter, async (req, res) => {
    if (env.adminPasscode) {
      res.status(403).json({ error: 'Admin passcode is managed via server environment configuration.' });
      return;
    }
    const password = sanitizeTextInput(req.body?.password, 128);
    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      return;
    }
    const { salt, hash } = hashPasswordScrypt(password);
    const ok = await claimAdminCredentialOnce(salt, hash);
    if (!ok) {
      res.status(409).json({ error: 'Admin password has already been claimed. Please sign in.' });
      return;
    }
    const token = issueAdminToken();
    res.json({ token });
  });

  router.post('/admin/login', adminAuthLimiter, async (req, res) => {
    const password = sanitizeTextInput(req.body?.password, 128);
    if (!password) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    if (env.adminPasscode) {
      if (!verifyPlainPasscodeTimingSafe(password, env.adminPasscode)) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }
      res.json({ token: issueAdminToken() });
      return;
    }

    const claimed = await getAdminCredential();
    if (!claimed) {
      res.status(400).json({ error: 'Admin password has not been set up yet.' });
      return;
    }
    if (!verifyPasswordScrypt(password, claimed.salt, claimed.hash)) {
      res.status(401).json({ error: 'Invalid admin credentials.' });
      return;
    }
    res.json({ token: issueAdminToken() });
  });

  router.get('/admin/overview', requireAdminAuth, async (_req, res) => {
    try {
      const [stats, categories, examples, quizQuestions] = await Promise.all([
        getPlatformStats(),
        getCategories(),
        getExamples(),
        getQuizQuestions(),
      ]);

      res.json({
        stats,
        categories,
        examples,
        quizQuestions,
        configStatus: {
          geminiConfigured: Boolean(env.geminiApiKey && env.geminiApiKey !== 'MY_GEMINI_API_KEY'),
          safeBrowsingConfigured: Boolean(env.safeBrowsingApiKey),
          virusTotalConfigured: Boolean(env.virusTotalApiKey),
          mongodbConfigured: Boolean(env.mongodbUri),
          databaseMode: getDatabaseMode(),
          ocrEngine: env.geminiApiKey ? 'Gemini Multimodal + Tesseract OCR' : 'Tesseract OCR',
        },
      });
    } catch {
      res.status(500).json({ error: 'Failed to load admin overview.' });
    }
  });

  router.post('/admin/categories', requireAdminAuth, async (req, res) => {
    const name = sanitizeTextInput(req.body?.name, 80);
    const description = sanitizeTextInput(req.body?.description, 240);
    const icon = sanitizeTextInput(req.body?.icon || 'ShieldAlert', 40);
    const riskTag = sanitizeTextInput(req.body?.riskTag || 'Cyber Threat', 40);
    const recommendedInput =
      req.body?.recommendedInput === 'url' || req.body?.recommendedInput === 'screenshot'
        ? req.body.recommendedInput
        : 'text';

    if (name.length < 3 || description.length < 8) {
      res.status(400).json({ error: 'Category name and description are required.' });
      return;
    }

    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const category: CyberCategory = {
      id: `${slug}-${Date.now().toString(36)}`,
      name,
      slug,
      description,
      icon,
      recommendedInput,
      riskTag,
    };
    await createCategory(category);
    res.status(201).json({ category });
  });

  router.put('/admin/categories/:id', requireAdminAuth, async (req, res) => {
    const id = sanitizeTextInput(req.params.id, 80);
    const name = sanitizeTextInput(req.body?.name, 80);
    const description = sanitizeTextInput(req.body?.description, 240);
    const riskTag = sanitizeTextInput(req.body?.riskTag, 40);
    if (!id || !name || !description) {
      res.status(400).json({ error: 'Category id, name, and description are required.' });
      return;
    }
    const updated = await updateCategory(id, { name, description, ...(riskTag ? { riskTag } : {}) });
    if (!updated) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ category: updated });
  });

  router.delete('/admin/categories/:id', requireAdminAuth, async (req, res) => {
    const id = sanitizeTextInput(req.params.id, 80);
    const ok = await deleteCategory(id);
    if (!ok) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  router.put('/admin/examples/:categoryId', requireAdminAuth, async (req, res) => {
    const categoryId = sanitizeTextInput(req.params.categoryId, 80);
    const categoryName = sanitizeTextInput(req.body?.categoryName, 80);
    const sampleMessage = sanitizeTextInput(req.body?.sampleMessage, 1500);
    const whyCriminalsUseIt = sanitizeTextInput(req.body?.whyCriminalsUseIt, 800);
    const warningSigns = Array.isArray(req.body?.warningSigns)
      ? req.body.warningSigns.map((s: unknown) => sanitizeTextInput(s, 200)).filter(Boolean)
      : [];
    const howToStaySafe = Array.isArray(req.body?.howToStaySafe)
      ? req.body.howToStaySafe.map((s: unknown) => sanitizeTextInput(s, 200)).filter(Boolean)
      : [];

    if (!categoryId || !sampleMessage || !whyCriminalsUseIt) {
      res.status(400).json({ error: 'Sample message and explanation are required.' });
      return;
    }

    const example: CyberExample = {
      categoryId,
      categoryName: categoryName || categoryId,
      simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
      sampleMessage,
      whyCriminalsUseIt,
      warningSigns,
      howToStaySafe,
    };

    await upsertExample(example);
    res.json({ example });
  });

  router.post('/admin/quiz', requireAdminAuth, async (req, res) => {
    const questionText = sanitizeTextInput(req.body?.question, 300);
    const scenario = sanitizeTextInput(req.body?.scenario, 300);
    const category = sanitizeTextInput(req.body?.category || 'General Cyber Safety', 80);
    const explanation = sanitizeTextInput(req.body?.explanation, 400);
    const options = Array.isArray(req.body?.options)
      ? req.body.options.map((o: unknown) => sanitizeTextInput(o, 180)).filter(Boolean)
      : [];
    const correctIndex = Number(req.body?.correctIndex);

    if (
      !questionText ||
      options.length < 2 ||
      Number.isNaN(correctIndex) ||
      correctIndex < 0 ||
      correctIndex >= options.length
    ) {
      res.status(400).json({ error: 'Valid question, at least 2 options, and correctIndex are required.' });
      return;
    }

    const newQ: QuizQuestion = {
      id: `q-${Date.now().toString(36)}`,
      question: questionText,
      scenario: scenario || 'Evaluate the safest cybersecurity choice below.',
      options,
      correctIndex,
      explanation: explanation || 'Verify unexpected requests through official channels.',
      category,
    };
    await addQuizQuestion(newQ);
    res.status(201).json({ question: newQ });
  });

  router.delete('/admin/quiz/:id', requireAdminAuth, async (req, res) => {
    const id = sanitizeTextInput(req.params.id, 80);
    const ok = await deleteQuizQuestion(id);
    if (!ok) {
      res.status(404).json({ error: 'Quiz question not found.' });
      return;
    }
    res.json({ deleted: true });
  });

  return router;
}
