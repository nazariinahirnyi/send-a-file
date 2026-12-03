'use strict';

// Send a file, get a 6-digit code. The file is deleted after one
// successful download or after 10 minutes.

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT) || 3847;
const TTL_MS = Number(process.env.FILE_TTL_MS) || 10 * 60 * 1000;
const MAX_BYTES = Number(process.env.MAX_BYTES) || 100 * 1024 * 1024;
const MAX_FILES = 50;
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));

fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
// Codes live in memory, so files left from a previous process cannot be fetched.
for (const name of fs.readdirSync(DATA_DIR)) {
  fs.unlink(path.join(DATA_DIR, name), () => {});
}

/** @type {Map<string, { path: string, filename: string, size: number, expiresAt: number, claimed: boolean }>} */
const files = new Map();

function sweep() {
  const now = Date.now();
  for (const [code, entry] of files) {
    const stale = entry.expiresAt <= now && !entry.claimed;
    const abandoned = entry.expiresAt + 2 * 60 * 1000 <= now;
    if (stale || abandoned) remove(code);
  }
}

setInterval(sweep, 2000).unref();

function remove(code) {
  const entry = files.get(code);
  if (!entry) return;
  files.delete(code);
  fs.unlink(entry.path, () => {});
}

function makeCode() {
  for (let i = 0; i < 25; i++) {
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    if (!files.has(code)) return code;
  }
  return null;
}

function safeName(raw) {
  let name = String(raw || '');
  try {
    name = decodeURIComponent(name);
  } catch {
    // Keep the raw header value if it is not valid percent-encoding.
  }
  name = name.replace(/\\/g, '/').split('/').pop() || '';
  name = name.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!name || name === '.' || name === '..') name = 'file';
  if (name.length > 180) {
    const ext = path.extname(name).slice(0, 32);
    name = name.slice(0, 180 - ext.length) + ext;
  }
  return name;
}

function headerValue(req, name) {
  const value = req.headers[name];
  if (Array.isArray(value)) return value[0] || '';
  return value || '';
}

function contentDisposition(filename) {
  const ascii = filename.replace(/[^\x20-\x7E]/g, '_').replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/g,
    (ch) => '%' + ch.charCodeAt(0).toString(16).toUpperCase()
  );
  return "attachment; filename=\"" + ascii + "\"; filename*=UTF-8''" + encoded;
}

function sendJson(res, status, obj) {
  if (res.headersSent || res.writableEnded) return;
  const body = Buffer.from(JSON.stringify(obj));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function handleSend(req, res) {
  if (files.size >= MAX_FILES) {
    sendJson(res, 503, { error: 'The server is full. Try again in a few minutes.' });
    req.destroy();
    return;
  }

  const declared = headerValue(req, 'content-length');
  if (declared) {
    const n = Number(declared);
    if (!Number.isInteger(n) || n < 0) {
      sendJson(res, 400, { error: 'Upload failed. Try again.' });
      req.resume();
      return;
    }
    if (n > MAX_BYTES) {
      sendJson(res, 413, { error: 'That file is too large. Limit is 100 MB.' });
      req.destroy();
      return;
    }
  }

  const filename = safeName(headerValue(req, 'x-filename') || 'file');
  const tmp = path.join(DATA_DIR, crypto.randomBytes(16).toString('hex'));
  const out = fs.createWriteStream(tmp, { flags: 'w', mode: 0o600 });
  let received = 0;
  let aborted = false;

  const fail = (status, error) => {
    if (aborted) return;
    aborted = true;
    sendJson(res, status, { error });
    fs.unlink(tmp, () => {});
    out.destroy();
    // Answer first, then drop the rest of the upload. Destroying the
    // socket in the same turn can discard the response.
    setImmediate(() => {
      req.destroy();
    });
  };

  req.on('data', (chunk) => {
    if (aborted) return;
    received += chunk.length;
    if (received > MAX_BYTES) {
      req.pause();
      fail(413, 'That file is too large. Limit is 100 MB.');
      return;
    }
    if (!out.write(chunk)) req.pause();
  });

  out.on('drain', () => {
    if (!aborted) req.resume();
  });

  req.on('error', () => fail(400, 'Upload failed. Try again.'));
  out.on('error', () => fail(500, 'Could not store that file.'));
  req.on('aborted', () => {
    if (aborted) return;
    aborted = true;
    out.destroy();
    fs.unlink(tmp, () => {});
  });

  req.on('end', () => {
    if (aborted) return;
    out.end((err) => {
      if (aborted) return;
      if (err) {
        fail(500, 'Could not store that file.');
        return;
      }
      const code = makeCode();
      if (!code) {
        fs.unlink(tmp, () => {});
        sendJson(res, 503, { error: 'The server is full. Try again in a few minutes.' });
        return;
      }
      files.set(code, {
        path: tmp,
        filename,
        size: received,
        expiresAt: Date.now() + TTL_MS,
        claimed: false,
      });
      sendJson(res, 201, { code });
    });
  });
}

function handleReceive(req, res, code) {
  if (!/^\d{6}$/.test(code)) {
    sendJson(res, 400, { error: 'Enter a 6-digit code.' });
    return;
  }

  const entry = files.get(code);
  if (!entry || entry.expiresAt <= Date.now()) {
    if (entry) remove(code);
    sendJson(res, 404, { error: 'No file for that code.' });
    return;
  }
  if (entry.claimed) {
    sendJson(res, 410, { error: 'That file was already downloaded.' });
    return;
  }

  entry.claimed = true;
  fs.stat(entry.path, (err, st) => {
    if (err || !st.isFile()) {
      remove(code);
      sendJson(res, 404, { error: 'No file for that code.' });
      return;
    }

    let finished = false;
    const release = () => {
      if (!finished && files.get(code) === entry) entry.claimed = false;
    };
    const done = () => {
      if (finished) return;
      finished = true;
      remove(code);
    };

    res.writeHead(200, {
      'Content-Type': 'application/octet-stream',
      'Content-Length': st.size,
      'Content-Disposition': contentDisposition(entry.filename),
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });

    const stream = fs.createReadStream(entry.path);
    stream.on('error', () => {
      if (!res.headersSent) sendJson(res, 500, { error: 'Could not read that file.' });
      else if (!finished) res.destroy();
      release();
    });
    res.on('finish', done);
    res.on('close', () => {
      if (res.writableFinished) done();
      else release();
    });
    stream.pipe(res);
  });
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function serveStatic(req, res, pathname) {
  if (pathname.includes('\0')) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }
  if (pathname === '/favicon.ico') pathname = '/icon-192.png';
  const rel = pathname === '/' ? '/index.html' : pathname;
  const file = path.resolve(PUBLIC_DIR, '.' + rel);
  if (!file.startsWith(PUBLIC_DIR + path.sep)) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      sendJson(res, 404, { error: 'Not found.' });
      return;
    }
    const ext = path.extname(file);
    const headers = {
      'Content-Type': TYPES[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': ext === '.html' || path.basename(file) === 'sw.js' ? 'no-cache' : 'public, max-age=300',
    };
    if (ext === '.html') {
      headers['Content-Security-Policy'] = "default-src 'self'; style-src 'self'; script-src 'self'; frame-src 'self'; form-action 'self'; base-uri 'none'";
      headers['Referrer-Policy'] = 'no-referrer';
    }
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  req.on('error', () => {});
  res.on('error', () => {});

  let url;
  try {
    url = new URL(req.url, 'http://localhost');
  } catch {
    sendJson(res, 400, { error: 'Bad request.' });
    return;
  }

  const pathname = url.pathname;

  if (req.method === 'POST' && pathname === '/api/send') {
    handleSend(req, res);
    return;
  }

  const receive = pathname.match(/^\/api\/receive\/([^/]+)$/);
  if (receive && (req.method === 'GET' || req.method === 'HEAD')) {
    let code = receive[1];
    try {
      code = decodeURIComponent(code);
    } catch {
      sendJson(res, 400, { error: 'Enter a 6-digit code.' });
      return;
    }
    if (req.method === 'HEAD') {
      const entry = /^\d{6}$/.test(code) ? files.get(code) : null;
      if (!entry || entry.claimed || entry.expiresAt <= Date.now()) {
        sendJson(res, 404, { error: 'No file for that code.' });
        return;
      }
      res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Length': entry.size,
        'Content-Disposition': contentDisposition(entry.filename),
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end();
      return;
    }
    handleReceive(req, res, code);
    return;
  }

  if (pathname === '/api' || pathname.startsWith('/api/')) {
    sendJson(res, 404, { error: 'Not found.' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }

  serveStatic(req, res, pathname);
});

server.requestTimeout = 15 * 60 * 1000;
server.headersTimeout = 60 * 1000;

server.on('error', (err) => {
  console.error(err.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  console.log('Listening on ' + HOST + ':' + PORT);
});
