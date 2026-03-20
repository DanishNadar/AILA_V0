import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bundledRoot = path.resolve(__dirname, '..');

export async function readJson(relativePath) {
  const candidates = [
    path.join(process.cwd(), relativePath),
    path.join(bundledRoot, relativePath)
  ];

  let lastError = null;
  for (const target of candidates) {
    try {
      return JSON.parse(await readFile(target, 'utf8'));
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error(`Unable to read ${relativePath}`);
}
