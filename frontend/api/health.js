import { json, withSecurityHeaders } from '../lib/response-utils.mjs';

export async function GET() {
  return withSecurityHeaders(json({ ok: true, service: 'aila-api' }));
}
