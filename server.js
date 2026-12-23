'use strict';
/** Zero-dependency HTTP server: web UI + JSON API. */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { auditHtml } = require('./src/audit');
const { fetchPage } = require('./src/fetchPage');
const { toMarkdown } = require('./src/report');

const ROOT = __dirname;
const PORT = process.env.PORT || 4178;
const ALLOW_LOCALHOST = process.env.ALLOW_LOCALHOST === '1'; // local dev only; never enable on a public deploy
const MAX_BODY = 3_000_000;

const STATIC = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['public/styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['public/app.js', 'text/javascript; charset=utf-8'],
  '/fixtures/poor-landing-page.html': ['fixtures/poor-landing-page.html', 'text/html; charset=utf-8'],
  '/fixtures/strong-landing-page.html': ['fixtures/strong-landing-page.html', 'text/html; charset=utf-8'],
};

function send(res, status, body, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'content-type': type, 'x-content-type-options': 'nosniff' });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (req.method === 'GET' && url.pathname === '/api/health')
      return send(res, 200, JSON.stringify({ ok: true, tool: 'seo-funnel-audit-tool', lab: true }));

    if (req.method === 'GET' && STATIC[url.pathname]) {
      const [file, type] = STATIC[url.pathname];
      return send(res, 200, fs.readFileSync(path.join(ROOT, file)), type);
    }

    if (req.method === 'POST' && url.pathname === '/api/audit') {
      const chunks = []; let total = 0;
      for await (const chunk of req) {
        total += chunk.length;
        if (total > MAX_BODY) return send(res, 413, JSON.stringify({ error: 'Request body too large (3 MB cap)' }));
        chunks.push(chunk);
      }
      let body;
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
      catch { return send(res, 400, JSON.stringify({ error: 'Body must be JSON' })); }

      let html = body.html, pageUrl = body.url || '';
      if (!html && pageUrl) {
        const fetched = await fetchPage(pageUrl, { allowLocalhost: ALLOW_LOCALHOST });
        html = fetched.html; pageUrl = fetched.finalUrl;
      }
      if (!html) return send(res, 400, JSON.stringify({ error: 'Provide either "html" or "url"' }));

      const result = auditHtml(html, {
        url: pageUrl, keyword: body.keyword || '',
        knownPaths: Array.isArray(body.knownPaths) ? body.knownPaths.slice(0, 500) : undefined,
      });
      return send(res, 200, JSON.stringify({ ...result, markdown: toMarkdown(result) }));
    }

    return send(res, 404, JSON.stringify({ error: 'Not found' }));
  } catch (err) {
    return send(res, 400, JSON.stringify({ error: err.message }));
  }
});

if (require.main === module) {
  server.listen(PORT, () => console.log(`SEO & Funnel Audit Tool (lab) → http://localhost:${PORT}`));
}
module.exports = server;
