import http from 'node:http';
import path from 'node:path';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadLocalEnv } from './lib/app-config.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
await loadLocalEnv(path.join(__dirname, '.env.local'));

const port = Number(process.env.PORT || 3000);
const publicDir = path.join(__dirname, 'src');
const dataDir = path.join(__dirname, 'data');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function ext(filePath) {
  const index = filePath.lastIndexOf('.');
  return index >= 0 ? filePath.slice(index) : '';
}

async function toWebRequest(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost:'+port}`);
  const init = {
    method: req.method,
    headers: req.headers,
  };
  if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
    init.body = body;
    init.duplex = 'half';
  }
  return new Request(url, init);
}

async function sendWebResponse(webResponse, res) {
  res.statusCode = webResponse.status;
  webResponse.headers.forEach((value, key) => res.setHeader(key, value));
  if (!webResponse.body) {
    res.end();
    return;
  }
  const reader = webResponse.body.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    res.write(Buffer.from(value));
  }
  res.end();
}

async function serveStatic(req, res) {
  const url = new URL(req.url || '/', `http://${req.headers.host}`);
  let pathname = url.pathname;
  if (pathname === '/') pathname = '/index.html';
  const rootDir = pathname.startsWith('/data/') ? dataDir : publicDir;
  const relativePath = pathname.startsWith('/data/') ? pathname.slice('/data'.length) : pathname;
  const filePath = path.join(rootDir, relativePath);
  if (!filePath.startsWith(rootDir) || !existsSync(filePath)) {
    res.statusCode = 404;
    res.end('Not found');
    return;
  }
  const body = await readFile(filePath);
  res.setHeader('Content-Type', mime[ext(filePath)] || 'application/octet-stream');
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      const modulePath = path.join(__dirname, url.pathname.slice(1) + '.js');
      const mod = await import(pathToFileURL(modulePath).href + `?t=${Date.now()}`);
      const request = await toWebRequest(req);
      const method = (req.method || 'GET').toUpperCase();
      let response;
      if (typeof mod[method] === 'function') {
        response = await mod[method](request);
      } else if (mod.default && typeof mod.default.fetch === 'function') {
        response = await mod.default.fetch(request);
      } else if (typeof mod.default === 'function') {
        response = await mod.default(request);
      } else {
        response = new Response(JSON.stringify({ error: 'Method not allowed' }), {
          status: 405,
          headers: { 'Content-Type': 'application/json; charset=utf-8' }
        });
      }
      await sendWebResponse(response, res);
      return;
    }
    await serveStatic(req, res);
  } catch (error) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(`Dev server error: ${error?.message || error}`);
  }
});

server.listen(port, () => {
  console.log(`[AILA][dev] http://localhost:${port}`);
});
