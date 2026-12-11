const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const envCandidates = [
  path.resolve(__dirname, '../../.env'),
  path.resolve(__dirname, '../../../.env'),
  path.resolve(__dirname, '../../../../.env')
];
const fileEnvironment = {};
for (const envPath of envCandidates) {
  if (!fs.existsSync(envPath)) continue;
  const parsed = dotenv.parse(fs.readFileSync(envPath));
  for (const [key, value] of Object.entries(parsed)) {
    if (value.trim() && !fileEnvironment[key]) fileEnvironment[key] = value;
  }
}
for (const [key, value] of Object.entries(fileEnvironment)) {
  if (!process.env[key] || !process.env[key].trim()) process.env[key] = value;
}

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';

module.exports = {
  PORT: parseInt(process.env.PORT, 10) || 5000,
  NODE_ENV,
  DB_HOST: process.env.DB_HOST || process.env.MYSQLHOST || 'localhost',
  DB_PORT: parseInt(process.env.DB_PORT || process.env.MYSQLPORT, 10) || 3306,
  DB_USER: process.env.DB_USER || process.env.MYSQLUSER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || '',
  DB_NAME: process.env.DB_NAME || process.env.MYSQLDATABASE || 'resumeiq',
  JWT_SECRET: process.env.JWT_SECRET || (isProduction ? '' : 'resumeiq_development_only_secret'),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '2h',
  PRIMARY_AI_API_KEY: process.env.PRIMARY_AI_API_KEY || process.env.AI_API_KEY || '',
  AI_API_KEY: process.env.AI_API_KEY || '',
  FALLBACK_AI_API_KEY: process.env.FALLBACK_AI_API_KEY || process.env.GEMINI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || 'llama-3.3-70b-versatile',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  AI_TIMEOUT_MS: parseInt(process.env.AI_TIMEOUT_MS, 10) || 10000,
  MAX_UPLOAD_MB: parseInt(process.env.MAX_UPLOAD_MB, 10) || 5,
  CLIENT_URL: process.env.CLIENT_URL || (
    process.env.RAILWAY_PUBLIC_DOMAIN
      ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
      : (isProduction ? '' : 'http://localhost:5173')
  ),
  CORS_ORIGINS: (process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
  INITIAL_ADMIN_EMAIL: process.env.INITIAL_ADMIN_EMAIL || '',
  INITIAL_ADMIN_PASSWORD: process.env.INITIAL_ADMIN_PASSWORD || '',
  INITIAL_ADMIN_NAME: process.env.INITIAL_ADMIN_NAME || 'ResumeIQ Administrator',
  UPLOAD_DIR: path.resolve(process.env.UPLOAD_DIR || path.resolve(__dirname, '../../uploads')),
  DATA_DIR: path.resolve(process.env.DATA_DIR || path.resolve(__dirname, '../../data'))
};
