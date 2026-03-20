import { loadTerms } from '../lib/terms-store.mjs';
import { json, withSecurityHeaders } from '../lib/response-utils.mjs';

export async function GET() {
  return withSecurityHeaders(json(await loadTerms()));
}
