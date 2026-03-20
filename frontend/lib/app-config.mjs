import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

export async function loadLocalEnv(filePath) {
  if (!existsSync(filePath)) return;
  const raw = await readFile(filePath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const index = trimmed.indexOf('=');
    if (index < 0) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

export function getAppConfig() {
  return {
    appTitle: process.env.AILA_APP_TITLE || 'AILA Leadership Studio',
    demoMode: process.env.AILA_DEMO_MODE === '1',
    chatModel: process.env.GROQ_CHAT_MODEL || 'llama-3.1-8b-instant',
    sttModel: process.env.GROQ_STT_MODEL || 'whisper-large-v3-turbo',
    zdrExpected: process.env.GROQ_ZDR_EXPECTED === '1',
    appBaseUrl: process.env.APP_BASE_URL || '',
    maxResponseTokens: Number(process.env.AILA_MAX_RESPONSE_TOKENS || 140),
    maxCoachTokens: Number(process.env.AILA_MAX_COACH_TOKENS || 110),
    allowedOrigin: process.env.AILA_ALLOWED_ORIGIN || ''
  };
}
