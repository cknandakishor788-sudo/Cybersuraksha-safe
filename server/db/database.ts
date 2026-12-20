import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { MongoClient, Db } from 'mongodb';
import { env } from '../config/env';
import { SEED_CATEGORIES, SEED_EXAMPLES, SEED_QUIZ_QUESTIONS } from './seedData';
import {
  CyberCategory,
  CyberExample,
  InputMethod,
  PlatformStats,
  QuizQuestion,
  ThreatStatus,
} from '../../src/types/cyber';

export interface AnonymizedScanRecord {
  id: string;
  categoryId: string;
  categoryName: string;
  inputMethod: InputMethod;
  status: ThreatStatus;
  threatName: string;
  servicesUsed: string[];
  analyzedAt: string;
}

interface LocalDbSchema {
  categories: CyberCategory[];
  examples: CyberExample[];
  quizQuestions: QuizQuestion[];
  scanLogs: AnonymizedScanRecord[];
  adminCredential?: {
    salt: string;
    hash: string;
    claimedAt: string;
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const LOCAL_DB_PATH = path.join(DATA_DIR, 'cyber_suraksha_db.json');

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;
let databaseMode: 'mongodb' | 'local_file' = 'local_file';

function normalizeLegacyStatus(raw: unknown): ThreatStatus {
  if (raw === 'SAFE' || raw === 'WARNING' || raw === 'DANGEROUS' || raw === 'INCONCLUSIVE') {
    return raw;
  }
  if (raw === 'HIGH RISK' || raw === 'UNSAFE') return 'DANGEROUS';
  if (raw === 'MEDIUM RISK' || raw === 'SUSPICIOUS') return 'WARNING';
  if (raw === 'LOW RISK') return 'SAFE';
  return 'INCONCLUSIVE';
}

function readLocalStore(): LocalDbSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(LOCAL_DB_PATH)) {
    const initial: LocalDbSchema = {
      categories: SEED_CATEGORIES,
      examples: SEED_EXAMPLES,
      quizQuestions: SEED_QUIZ_QUESTIONS,
      scanLogs: [],
    };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as LocalDbSchema;
    return {
      categories: parsed.categories?.length ? parsed.categories : SEED_CATEGORIES,
      examples: parsed.examples?.length ? parsed.examples : SEED_EXAMPLES,
      quizQuestions: parsed.quizQuestions?.length ? parsed.quizQuestions : SEED_QUIZ_QUESTIONS,
      scanLogs: Array.isArray(parsed.scanLogs) ? parsed.scanLogs : [],
      adminCredential: parsed.adminCredential,
    };
  } catch {
    const fallback: LocalDbSchema = {
      categories: SEED_CATEGORIES,
      examples: SEED_EXAMPLES,
      quizQuestions: SEED_QUIZ_QUESTIONS,
      scanLogs: [],
    };
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeLocalStore(data: LocalDbSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

export async function initDatabase(): Promise<'mongodb' | 'local_file'> {
  if (env.mongodbUri) {
    try {
      mongoClient = new MongoClient(env.mongodbUri, { serverSelectionTimeoutMS: 5000 });
      await mongoClient.connect();
      mongoDb = mongoClient.db();
      databaseMode = 'mongodb';

      const categoriesCol = mongoDb.collection<CyberCategory>('categories');
      if ((await categoriesCol.countDocuments()) === 0) {
        await categoriesCol.insertMany(SEED_CATEGORIES);
      }

      const examplesCol = mongoDb.collection<CyberExample>('examples');
      if ((await examplesCol.countDocuments()) === 0) {
        await examplesCol.insertMany(SEED_EXAMPLES);
      }

      const quizCol = mongoDb.collection<QuizQuestion>('quiz_questions');
      if ((await quizCol.countDocuments()) === 0) {
        await quizCol.insertMany(SEED_QUIZ_QUESTIONS);
      }

      return 'mongodb';
    } catch (err) {
      console.warn('MongoDB unavailable, using persistent local store:', (err as Error).message);
      mongoClient = null;
      mongoDb = null;
      databaseMode = 'local_file';
    }
  }
  readLocalStore();
  return databaseMode;
}

export function getDatabaseMode(): 'mongodb' | 'local_file' {
  return databaseMode;
}

export async function getCategories(): Promise<CyberCategory[]> {
  if (mongoDb) {
    return mongoDb.collection<CyberCategory>('categories').find({}, { projection: { _id: 0 } }).toArray();
  }
  return readLocalStore().categories;
}

export async function createCategory(category: CyberCategory): Promise<CyberCategory> {
  if (mongoDb) {
    await mongoDb.collection<CyberCategory>('categories').insertOne({ ...category });
    return category;
  }
  const store = readLocalStore();
  store.categories.push(category);
  writeLocalStore(store);
  return category;
}

export async function updateCategory(id: string, patch: Partial<CyberCategory>): Promise<CyberCategory | null> {
  if (mongoDb) {
    const res = await mongoDb.collection<CyberCategory>('categories').findOneAndUpdate(
      { id },
      { $set: patch },
      { returnDocument: 'after', projection: { _id: 0 } }
    );
    return res ?? null;
  }
  const store = readLocalStore();
  const idx = store.categories.findIndex((c) => c.id === id);
  if (idx === -1) return null;
  store.categories[idx] = { ...store.categories[idx], ...patch, id };
  writeLocalStore(store);
  return store.categories[idx];
}

export async function deleteCategory(id: string): Promise<boolean> {
  if (mongoDb) {
    const res = await mongoDb.collection<CyberCategory>('categories').deleteOne({ id });
    return res.deletedCount > 0;
  }
  const store = readLocalStore();
  const before = store.categories.length;
  store.categories = store.categories.filter((c) => c.id !== id);
  if (store.categories.length === before) return false;
  writeLocalStore(store);
  return true;
}

export async function getExamples(): Promise<CyberExample[]> {
  if (mongoDb) {
    return mongoDb.collection<CyberExample>('examples').find({}, { projection: { _id: 0 } }).toArray();
  }
  return readLocalStore().examples;
}

export async function upsertExample(example: CyberExample): Promise<CyberExample> {
  if (mongoDb) {
    await mongoDb.collection<CyberExample>('examples').updateOne(
      { categoryId: example.categoryId },
      { $set: example },
      { upsert: true }
    );
    return example;
  }
  const store = readLocalStore();
  const idx = store.examples.findIndex((e) => e.categoryId === example.categoryId);
  if (idx === -1) {
    store.examples.push(example);
  } else {
    store.examples[idx] = example;
  }
  writeLocalStore(store);
  return example;
}

export async function getQuizQuestions(): Promise<QuizQuestion[]> {
  if (mongoDb) {
    return mongoDb.collection<QuizQuestion>('quiz_questions').find({}, { projection: { _id: 0 } }).toArray();
  }
  return readLocalStore().quizQuestions;
}

export async function addQuizQuestion(question: QuizQuestion): Promise<QuizQuestion> {
  if (mongoDb) {
    await mongoDb.collection<QuizQuestion>('quiz_questions').insertOne({ ...question });
    return question;
  }
  const store = readLocalStore();
  store.quizQuestions.push(question);
  writeLocalStore(store);
  return question;
}

export async function deleteQuizQuestion(id: string): Promise<boolean> {
  if (mongoDb) {
    const res = await mongoDb.collection<QuizQuestion>('quiz_questions').deleteOne({ id });
    return res.deletedCount > 0;
  }
  const store = readLocalStore();
  const before = store.quizQuestions.length;
  store.quizQuestions = store.quizQuestions.filter((q) => q.id !== id);
  if (store.quizQuestions.length === before) return false;
  writeLocalStore(store);
  return true;
}

export async function recordAnonymizedScan(record: Omit<AnonymizedScanRecord, 'id' | 'analyzedAt'>): Promise<void> {
  const entry: AnonymizedScanRecord = {
    ...record,
    id: crypto.randomUUID(),
    analyzedAt: new Date().toISOString(),
  };

  if (mongoDb) {
    await mongoDb.collection<AnonymizedScanRecord>('scan_logs').insertOne(entry);
    return;
  }
  const store = readLocalStore();
  store.scanLogs.unshift(entry);
  if (store.scanLogs.length > 500) {
    store.scanLogs = store.scanLogs.slice(0, 500);
  }
  writeLocalStore(store);
}

export async function getPlatformStats(): Promise<PlatformStats> {
  const categories = await getCategories();
  let logs: Array<AnonymizedScanRecord & { riskLevel?: string }> = [];
  let totalAnalyses = 0;

  if (mongoDb) {
    const col = mongoDb.collection<AnonymizedScanRecord>('scan_logs');
    totalAnalyses = await col.countDocuments();
    logs = await col.find({}, { projection: { _id: 0 } }).sort({ analyzedAt: -1 }).limit(100).toArray();
  } else {
    const store = readLocalStore();
    totalAnalyses = store.scanLogs.length;
    logs = store.scanLogs.slice(0, 100);
  }

  const statusDistribution = { safe: 0, warning: 0, dangerous: 0, inconclusive: 0 };
  const normalizedScans = logs.map((l) => {
    const st = normalizeLegacyStatus(l.status || l.riskLevel);
    if (st === 'DANGEROUS') statusDistribution.dangerous += 1;
    else if (st === 'WARNING') statusDistribution.warning += 1;
    else if (st === 'SAFE') statusDistribution.safe += 1;
    else statusDistribution.inconclusive += 1;
    return {
      id: l.id,
      categoryName: l.categoryName,
      inputMethod: l.inputMethod,
      status: st,
      threatName: l.threatName || (st === 'SAFE' ? 'No Threat Detected' : 'Security Check'),
      analyzedAt: l.analyzedAt,
    };
  });

  return {
    totalAnalyses,
    supportedCategories: categories.length,
    integratedServices: 5,
    statusDistribution,
    recentAnonymizedScans: normalizedScans.slice(0, 12),
    databaseMode,
  };
}

export async function getAdminCredential(): Promise<{ salt: string; hash: string; claimedAt: string } | null> {
  if (mongoDb) {
    const doc = await mongoDb.collection<{ key: string; salt: string; hash: string; claimedAt: string }>('admin_config').findOne({ key: 'admin_credential' });
    return doc ? { salt: doc.salt, hash: doc.hash, claimedAt: doc.claimedAt } : null;
  }
  return readLocalStore().adminCredential ?? null;
}

export async function claimAdminCredentialOnce(salt: string, hash: string): Promise<boolean> {
  const payload = { salt, hash, claimedAt: new Date().toISOString() };
  if (mongoDb) {
    const existing = await mongoDb.collection('admin_config').findOne({ key: 'admin_credential' });
    if (existing) return false;
    await mongoDb.collection('admin_config').insertOne({ key: 'admin_credential', ...payload });
    return true;
  }
  const store = readLocalStore();
  if (store.adminCredential) return false;
  store.adminCredential = payload;
  writeLocalStore(store);
  return true;
}
