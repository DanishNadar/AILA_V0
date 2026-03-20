import { loadScenarios } from '../lib/scenario-store.mjs';
import { getAppConfig } from '../lib/app-config.mjs';
import { json, withSecurityHeaders } from '../lib/response-utils.mjs';

export async function GET() {
  const config = getAppConfig();
  const scenarios = await loadScenarios();
  return withSecurityHeaders(json({
    scenarios,
    defaults: {
      chatModel: config.chatModel,
      sttModel: config.sttModel,
      demoMode: config.demoMode
    }
  }));
}
