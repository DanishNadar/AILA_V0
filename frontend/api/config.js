import { getAppConfig } from '../lib/app-config.mjs';
import { json, withSecurityHeaders } from '../lib/response-utils.mjs';

export async function GET() {
  const config = getAppConfig();
  return withSecurityHeaders(json({
    appTitle: config.appTitle,
    provider: 'Groq',
    chatModel: config.chatModel,
    sttModel: config.sttModel,
    demoMode: config.demoMode,
    zdrExpected: config.zdrExpected,
    supportsMicrophoneUpload: true,
    build: globalThis.AILA_BUILD || null
  }));
}
