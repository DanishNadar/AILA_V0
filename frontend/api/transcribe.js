import { getAppConfig } from '../lib/app-config.mjs';
import { transcribeAudio } from '../lib/groq.mjs';
import { demoTranscription } from '../lib/demo-ai.mjs';
import { errorJson, json, withSecurityHeaders } from '../lib/response-utils.mjs';

export async function POST(request) {
  if (request.method !== 'POST') {
    return withSecurityHeaders(errorJson('Method not allowed', 405));
  }

  const config = getAppConfig();
  if (config.demoMode) {
    return withSecurityHeaders(json(demoTranscription()));
  }

  try {
    const formData = await request.formData();
    const result = await transcribeAudio(formData);
    return withSecurityHeaders(json({ text: result?.text || '' }));
  } catch (error) {
    return withSecurityHeaders(errorJson(error?.message || 'Transcription failed', 500));
  }
}
