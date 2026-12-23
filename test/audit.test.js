'use strict';
/** Tests use local fixtures only — no external network. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { auditHtml } = require('../src/audit');
const { toMarkdown } = require('../src/report');
const { validateUrl, isPrivateIp } = require('../src/fetchPage');

const fixture = name => fs.readFileSync(path.join(__dirname, '..', 'fixtures', name), 'utf8');
const poor = () => auditHtml(fixture('poor-landing-page.html'), {
  url: 'https://example.com/PAGE_123.html?ref=x', keyword: 'online tutoring', knownPaths: ['/'],
});
const strong = () => auditHtml(fixture('strong-landing-page.html'), {
  url: 'https://example.com/online-tutoring', keyword: 'online tutoring',
  knownPaths: ['/', '/subjects', '/pricing', '/reviews', '/contact'],
});
const byId = (r, id) => r.checks.find(c => c.id === id);

/* Scoring bands / discrimination */
test('poor fixture scores low overall with many findings', () => {
  const r = poor();
  assert.ok(r.scores.overall < 45, `overall ${r.scores.overall}`);
  assert.equal(r.scores.bands.overall, 'poor');
  assert.ok(r.summary.fail >= 15, `fails ${r.summary.fail}`);
});
test('strong fixture scores high overall', () => {
  const r = strong();
  assert.ok(r.scores.overall >= 85, `overall ${r.scores.overall}`);
  assert.equal(r.scores.bands.overall, 'strong');
  assert.equal(r.summary.fail, 0);
});
test('strong fixture beats poor fixture by 40+ points', () => {
  assert.ok(strong().scores.overall - poor().scores.overall >= 40);
});
test('35 checks run with a keyword (21 SEO + 14 funnel)', () => {
  const r = strong();
  assert.equal(r.summary.checksRun, 35);
  assert.equal(r.checks.filter(c => c.category === 'seo').length, 21);
  assert.equal(r.checks.filter(c => c.category === 'funnel').length, 14);
});
test('every check has weight, status, detail, fix, impact and effort', () => {
  for (const c of poor().checks) {
    assert.ok(c.weight > 0 && ['pass', 'warn', 'fail'].includes(c.status));
    assert.ok(c.detail && c.fix && c.impact && c.effort);
  }
});
test('prioritised fixes exclude passes and put quick wins early', () => {
  const r = poor();
  assert.ok(r.prioritisedFixes.every(c => c.status !== 'pass'));
  assert.equal(r.prioritisedFixes.length, r.summary.warn + r.summary.fail);
  assert.ok(r.prioritisedFixes.slice(0, 5).some(c => c.quickWin));
});

/* SEO check groups */
test('title and meta checks fail on poor, pass on strong', () => {
  assert.equal(byId(poor(), 'title-length').status, 'fail');
  assert.equal(byId(poor(), 'meta-description').status, 'fail');
  assert.equal(byId(strong(), 'title-presence').status, 'pass');
  assert.equal(byId(strong(), 'meta-description-length').status, 'pass');
});
test('canonical, robots, OG and Twitter checks', () => {
  assert.equal(byId(strong(), 'canonical').status, 'pass');
  assert.equal(byId(strong(), 'open-graph').status, 'pass');
  assert.equal(byId(strong(), 'twitter-card').status, 'pass');
  assert.equal(byId(poor(), 'open-graph').status, 'fail');
  const noindex = auditHtml('<html><head><title>x</title><meta name="robots" content="noindex"></head><body><h1>Hi</h1></body></html>');
  assert.equal(byId(noindex, 'robots-meta').status, 'fail');
});
test('heading structure: single H1 and order', () => {
  assert.equal(byId(poor(), 'single-h1').status, 'fail');
  assert.equal(byId(strong(), 'single-h1').status, 'pass');
  assert.equal(byId(strong(), 'heading-order').status, 'pass');
});
test('image alt coverage', () => {
  assert.equal(byId(poor(), 'image-alt').status, 'fail');
  assert.equal(byId(strong(), 'image-alt').status, 'pass');
});
test('link profile and broken internal links against known paths', () => {
  assert.equal(byId(poor(), 'broken-links').status, 'fail');
  assert.match(byId(poor(), 'broken-links').detail, /old-page|missing-offer/);
  assert.equal(byId(strong(), 'broken-links').status, 'pass');
  assert.ok(strong().summary.internalLinks >= 3);
});
test('broken-link check warns (not fails) without known paths', () => {
  const r = auditHtml('<html><body><h1>Hi</h1><a href="/x">x</a></body></html>');
  assert.equal(byId(r, 'broken-links').status, 'warn');
});
test('structured data JSON-LD presence and parse', () => {
  assert.equal(byId(strong(), 'structured-data').status, 'pass');
  const bad = auditHtml('<html><head><script type="application/ld+json">{not json</script></head><body><h1>Hi</h1></body></html>');
  assert.equal(byId(bad, 'structured-data').status, 'fail');
});
test('lang, viewport and favicon', () => {
  assert.equal(byId(poor(), 'viewport').status, 'fail');
  assert.equal(byId(strong(), 'lang').status, 'pass');
  assert.equal(byId(strong(), 'viewport').status, 'pass');
  assert.equal(byId(strong(), 'favicon').status, 'pass');
});
test('URL slug quality', () => {
  assert.equal(byId(poor(), 'url-slug').status, 'fail');
  assert.equal(byId(strong(), 'url-slug').status, 'pass');
});
test('word count and readability estimate', () => {
  assert.equal(byId(poor(), 'word-count').status, 'fail');
  assert.equal(byId(strong(), 'word-count').status, 'pass');
  assert.ok(strong().summary.words >= 300);
});
test('keyword placement in title/H1/body', () => {
  assert.equal(byId(strong(), 'keyword-placement').status, 'pass');
  assert.equal(byId(poor(), 'keyword-placement').status, 'fail');
});
test('keyword check is omitted when no keyword supplied', () => {
  const r = auditHtml(fixture('strong-landing-page.html'));
  assert.equal(byId(r, 'keyword-placement'), undefined);
  assert.equal(r.summary.checksRun, 34);
});

/* Funnel check groups */
test('CTA presence, position and clarity', () => {
  assert.equal(byId(strong(), 'cta-presence').status, 'pass');
  assert.equal(byId(poor(), 'cta-clarity').status, 'fail');
  assert.equal(byId(poor(), 'cta-above-fold').status, 'fail');
});
test('form field count and labels', () => {
  assert.equal(byId(poor(), 'form-fields').status, 'fail');
  assert.equal(byId(poor(), 'form-labels').status, 'fail');
  assert.equal(byId(strong(), 'form-fields').status, 'pass');
  assert.equal(byId(strong(), 'form-labels').status, 'pass');
});
test('trust signals, pricing and offer clarity', () => {
  assert.equal(byId(strong(), 'trust-signals').status, 'pass');
  assert.equal(byId(strong(), 'pricing').status, 'pass');
  assert.equal(byId(strong(), 'offer-clarity').status, 'pass');
  assert.equal(byId(poor(), 'trust-signals').status, 'fail');
  assert.equal(byId(poor(), 'offer-clarity').status, 'fail');
});
test('analytics tag detection (GA4/GTM/Meta patterns)', () => {
  assert.equal(byId(strong(), 'analytics').status, 'pass');
  assert.match(byId(strong(), 'analytics').detail, /GA4/);
  assert.equal(byId(poor(), 'analytics').status, 'fail');
});
test('page weight and render-blocking resources', () => {
  assert.equal(byId(poor(), 'render-blocking').status, 'fail');
  assert.equal(byId(strong(), 'page-weight').status, 'pass');
});
test('contact options: tel, mailto, WhatsApp', () => {
  assert.equal(byId(strong(), 'contact-options').status, 'pass');
  assert.match(byId(strong(), 'contact-options').detail, /WhatsApp/);
  assert.equal(byId(poor(), 'contact-options').status, 'fail');
  assert.equal(byId(strong(), 'mobile-viewport').status, 'pass');
});

/* Reports */
test('Markdown report has scores, fix table and disclaimer', () => {
  const md = toMarkdown(poor(), { note: 'FICTIONAL fixture.' });
  assert.match(md, /# SEO & Funnel Audit Report/);
  assert.match(md, /FICTIONAL fixture/);
  assert.match(md, /Prioritised fixes \(quick wins first\)/);
  assert.match(md, /do not predict Google rankings/);
});
test('JSON result is serialisable with scores and checks', () => {
  const parsed = JSON.parse(JSON.stringify(strong()));
  assert.equal(typeof parsed.scores.overall, 'number');
  assert.equal(parsed.checks.length, 35);
  assert.equal(parsed.lab, true);
});
test('empty HTML is rejected', () => {
  assert.throws(() => auditHtml('   '), /non-empty/);
});

/* SSRF guard (no network) */
test('SSRF guard blocks private/reserved IPs and metadata address', () => {
  for (const u of ['http://127.0.0.1/admin', 'http://10.0.0.5/', 'http://172.16.0.1/',
    'http://192.168.1.1/', 'http://169.254.169.254/latest/meta-data/', 'http://[::1]/'])
    assert.throws(() => validateUrl(u), /blocked/, u);
});
test('SSRF guard blocks localhost/internal names unless explicitly allowed', () => {
  assert.throws(() => validateUrl('http://localhost:3000/'), /blocked/);
  assert.throws(() => validateUrl('http://db.internal/'), /blocked/);
  assert.equal(validateUrl('http://localhost:3000/', { allowLocalhost: true }).hostname, 'localhost');
});
test('SSRF guard rejects non-http schemes and embedded credentials', () => {
  assert.throws(() => validateUrl('file:///etc/passwd'), /http\/https/);
  assert.throws(() => validateUrl('https://user:pass@example.com/'), /credentials/);
  assert.throws(() => validateUrl('not a url'), /Invalid URL/);
});
test('public URLs pass validation; isPrivateIp classifies correctly', () => {
  assert.equal(validateUrl('https://example.com/page').hostname, 'example.com');
  assert.equal(isPrivateIp('8.8.8.8'), false);
  assert.equal(isPrivateIp('192.168.0.1'), true);
  assert.equal(isPrivateIp('::1'), true);
});
