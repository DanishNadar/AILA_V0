import { readJson } from './file-utils.mjs';

let cached = null;

export async function loadTerms() {
  if (!cached) cached = await readJson('data/terms.json');
  return cached;
}
