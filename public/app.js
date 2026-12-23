'use strict';
const $ = id => document.getElementById(id);
let lastResult = null;

async function loadFixture(name, url, keyword) {
  const res = await fetch(`/fixtures/${name}-landing-page.html`);
  $('html').value = await res.text();
  $('url').value = url;
  $('keyword').value = keyword;
  $('error').textContent = '';
}
$('load-poor').addEventListener('click', () =>
  loadFixture('poor', 'https://example.com/PAGE_123.html?ref=x', 'online tutoring'));
$('load-strong').addEventListener('click', () =>
  loadFixture('strong', 'https://example.com/online-tutoring', 'online tutoring'));

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function render() {
  if (!lastResult) return;
  const filter = $('filter').value;
  const list = filter === 'fixes' ? lastResult.prioritisedFixes
    : lastResult.checks.filter(c => filter === 'all' || c.category === filter);
  $('findings').innerHTML = list.map(c => `
    <li>
      <span class="badge ${c.status}">${c.status}</span>
      <strong>${esc(c.title)}</strong> <span class="detail">(${esc(c.category)} · impact ${esc(c.impact)} · effort ${esc(c.effort)}${c.quickWin ? ' · quick win' : ''})</span>
      <div class="detail">${esc(c.detail)}</div>
      ${c.status !== 'pass' ? `<div class="fix">Fix: ${esc(c.fix)}</div>` : ''}
    </li>`).join('') || '<li>Nothing to show — every check passed.</li>';
}
$('filter').addEventListener('change', render);

$('run').addEventListener('click', async () => {
  $('error').textContent = '';
  const html = $('html').value.trim();
  const payload = { keyword: $('keyword').value.trim() };
  if (html) { payload.html = html; payload.url = $('url').value.trim(); }
  else payload.url = $('url').value.trim();
  if (!payload.html && !payload.url) { $('error').textContent = 'Paste HTML or enter a URL first.'; return; }
  try {
    const res = await fetch('/api/audit', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    lastResult = data;
    $('results').hidden = false;
    $('score-seo').textContent = data.scores.seo;
    $('score-funnel').textContent = data.scores.funnel;
    $('score-overall').textContent = data.scores.overall;
    $('summary').textContent =
      `${data.summary.checksRun} checks — ${data.summary.pass} pass, ${data.summary.warn} warn, ${data.summary.fail} fail. ` +
      `Bands: SEO ${data.scores.bands.seo}, funnel ${data.scores.bands.funnel}. ${data.disclaimer}`;
    render();
  } catch (err) {
    $('error').textContent = err.message;
  }
});

function download(name, content, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
$('download-md').addEventListener('click', () => lastResult && download('audit-report.md', lastResult.markdown, 'text/markdown'));
$('download-json').addEventListener('click', () => lastResult && download('audit-report.json', JSON.stringify(lastResult, null, 2), 'application/json'));
