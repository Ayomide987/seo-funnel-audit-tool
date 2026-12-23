'use strict';
/**
 * Optional live fetching with SSRF guard, timeout and size caps.
 * Tests never touch the network; they exercise validateUrl only.
 * Known limit: DNS is checked before fetch, but a hostile DNS server could
 * rebind between check and connect (TOCTOU). Production hardening would pin
 * the resolved IP. Documented in README.
 */
const dns = require('node:dns').promises;
const net = require('node:net');

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 169 && b === 254) ||          // link-local / cloud metadata
      (a === 100 && b >= 64 && b <= 127);  // CGNAT
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    return v === '::1' || v === '::' || v.startsWith('fe8') || v.startsWith('fe9') ||
      v.startsWith('fea') || v.startsWith('feb') || v.startsWith('fc') || v.startsWith('fd') ||
      v.startsWith('::ffff:127.') || v.startsWith('::ffff:10.') || v.startsWith('::ffff:192.168.');
  }
  return true; // unparseable => treat as unsafe
}

function validateUrl(rawUrl, { allowLocalhost = false } = {}) {
  let u;
  try { u = new URL(rawUrl); } catch { throw new Error('Invalid URL'); }
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Only http/https URLs are allowed');
  if (u.username || u.password) throw new Error('URLs with embedded credentials are not allowed');
  const host = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  const isLocalName = host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal');
  if (isLocalName && !allowLocalhost) throw new Error('Local/internal hostnames are blocked (SSRF guard)');
  if (net.isIP(host) && isPrivateIp(host) && !allowLocalhost)
    throw new Error('Private/reserved IP addresses are blocked (SSRF guard)');
  return u;
}

async function assertPublicHost(u, { allowLocalhost = false } = {}) {
  if (allowLocalhost || net.isIP(u.hostname)) return;
  const records = await dns.lookup(u.hostname, { all: true });
  if (!records.length) throw new Error('Hostname did not resolve');
  for (const r of records) {
    if (isPrivateIp(r.address))
      throw new Error('Hostname resolves to a private/reserved IP (SSRF guard)');
  }
}

async function fetchPage(rawUrl, { allowLocalhost = false, timeoutMs = 8000, maxBytes = 2_000_000, maxRedirects = 3 } = {}) {
  let current = validateUrl(rawUrl, { allowLocalhost });
  for (let hop = 0; hop <= maxRedirects; hop++) {
    await assertPublicHost(current, { allowLocalhost });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res;
    try {
      res = await fetch(current, {
        redirect: 'manual', signal: controller.signal,
        headers: { 'user-agent': 'SeoFunnelAuditTool/1.0 (portfolio lab)', accept: 'text/html' },
      });
    } finally { clearTimeout(timer); }

    if ([301, 302, 303, 307, 308].includes(res.status)) {
      const loc = res.headers.get('location');
      if (!loc) throw new Error(`Redirect (${res.status}) without Location header`);
      current = validateUrl(new URL(loc, current).href, { allowLocalhost });
      continue;
    }
    if (!res.ok) throw new Error(`Fetch failed: HTTP ${res.status}`);
    const type = res.headers.get('content-type') || '';
    if (type && !/text\/html|application\/xhtml/i.test(type))
      throw new Error(`Not an HTML page (content-type: ${type})`);
    const declared = Number(res.headers.get('content-length') || 0);
    if (declared > maxBytes) throw new Error(`Page too large (${declared} bytes > ${maxBytes} cap)`);

    const reader = res.body.getReader();
    const chunks = []; let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); throw new Error(`Page exceeded ${maxBytes}-byte cap while downloading`); }
      chunks.push(Buffer.from(value));
    }
    return { html: Buffer.concat(chunks).toString('utf8'), finalUrl: current.href, bytes: total };
  }
  throw new Error(`Too many redirects (>${maxRedirects})`);
}

module.exports = { validateUrl, isPrivateIp, fetchPage };
