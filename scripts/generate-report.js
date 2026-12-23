'use strict';
/** Regenerates AUDIT-REPORT.md from the fictional poor fixture. No network. */
const fs = require('node:fs');
const path = require('node:path');
const { auditHtml } = require('../src/audit');
const { toMarkdown } = require('../src/report');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'fixtures', 'poor-landing-page.html'), 'utf8');
const result = auditHtml(html, {
  url: 'https://example.com/PAGE_123.html?ref=x',
  keyword: 'online tutoring',
  knownPaths: ['/'],
});
const md = toMarkdown(result, {
  note: 'FICTIONAL SAMPLE — "QuickDeals Hub" is an invented brand and this page was built to fail checks. ' +
    'Generated locally from fixtures/poor-landing-page.html with `npm run report`. Not a real client audit.',
});
fs.writeFileSync(path.join(root, 'AUDIT-REPORT.md'), md);
console.log(`AUDIT-REPORT.md written — overall ${result.scores.overall}/100 ` +
  `(SEO ${result.scores.seo}, funnel ${result.scores.funnel}, ` +
  `${result.summary.pass} pass / ${result.summary.warn} warn / ${result.summary.fail} fail)`);
