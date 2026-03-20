import { mkdir, readFile, rm, writeFile, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, 'src');
const distDir = path.join(__dirname, 'dist');

await rm(distDir, { recursive: true, force: true });
await mkdir(distDir, { recursive: true });
await cp(srcDir, distDir, { recursive: true });
await cp(path.join(__dirname, 'data'), path.join(distDir, 'data'), { recursive: true });

const version = JSON.parse(await readFile(path.join(__dirname, 'package.json'), 'utf8')).version;
const configJs = `window.AILA_BUILD = ${JSON.stringify({ version, builtAt: new Date().toISOString() }, null, 2)};\n`;
await writeFile(path.join(distDir, 'build-info.js'), configJs, 'utf8');
console.log('[AILA][build] dist ready');
