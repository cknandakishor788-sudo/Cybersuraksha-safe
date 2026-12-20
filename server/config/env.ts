import dotenv from 'dotenv';
import crypto from 'crypto';

dotenv.config();

const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

export const env = {
  port: Number(process.env.PORT || 3000),
  nodeEnv: process.env.NODE_ENV || 'development',
  geminiApiKey: process.env.GEMINI_API_KEY?.trim() || '',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  safeBrowsingApiKey: process.env.GOOGLE_SAFE_BROWSING_API_KEY?.trim() || '',
  virusTotalApiKey: process.env.VIRUSTOTAL_API_KEY?.trim() || '',
  adminPasscode: process.env.ADMIN_PASSCODE?.trim() || '',
  sessionSecret: process.env.SESSION_SECRET?.trim() || EPHEMERAL_SIGNING_KEY,
};
