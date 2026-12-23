'use strict';
/** Markdown report renderer for audit results. */

function toMarkdown(result, { note = '' } = {}) {
  const { scores, summary } = result;
  const lines = [];
  lines.push('# SEO & Funnel Audit Report');
  lines.push('');
  if (note) lines.push(`> ${note}`, '');
  lines.push(`- **URL:** ${result.url || '(pasted HTML)'}`);
  if (result.keyword) lines.push(`- **Target keyword:** "${result.keyword}"`);
  lines.push(`- **Audited:** ${result.auditedAt}`);
  lines.push(`- **Tool:** seo-funnel-audit-tool v${result.version} (portfolio lab by Ayomide Titus Alonge)`);
  lines.push('');
  lines.push('## Scores');
  lines.push('');
  lines.push('| Area | Score | Band |');
  lines.push('|---|---:|---|');
  lines.push(`| SEO | ${scores.seo}/100 | ${scores.bands.seo} |`);
  lines.push(`| Funnel / conversion | ${scores.funnel}/100 | ${scores.bands.funnel} |`);
  lines.push(`| **Overall** | **${scores.overall}/100** | **${scores.bands.overall}** |`);
  lines.push('');
  lines.push(`${summary.checksRun} checks run — ${summary.pass} pass, ${summary.warn} warn, ${summary.fail} fail. ` +
    `${summary.words} words, ${summary.internalLinks} internal / ${summary.externalLinks} external links, ` +
    `${summary.images} images, ${summary.ctas} CTA(s).`);
  lines.push('');
  lines.push('## Prioritised fixes (quick wins first)');
  lines.push('');
  if (!result.prioritisedFixes.length) lines.push('No fixes needed — every check passed.');
  else {
    lines.push('| # | Fix | Area | Status | Impact | Effort | Quick win |');
    lines.push('|---:|---|---|---|---|---|---|');
    result.prioritisedFixes.forEach((c, i) => {
      lines.push(`| ${i + 1} | **${c.title}** — ${c.fix} | ${c.category} | ${c.status} | ${c.impact} | ${c.effort} | ${c.quickWin ? 'yes' : 'no'} |`);
    });
  }
  lines.push('');
  for (const cat of ['seo', 'funnel']) {
    lines.push(`## ${cat === 'seo' ? 'SEO' : 'Funnel / conversion'} checks in detail`);
    lines.push('');
    for (const c of result.checks.filter(x => x.category === cat)) {
      const icon = c.status === 'pass' ? '✅' : c.status === 'warn' ? '⚠️' : '❌';
      lines.push(`### ${icon} ${c.title} — ${c.status.toUpperCase()} (weight ${c.weight})`);
      lines.push('');
      lines.push(`- **Found:** ${c.detail}`);
      if (c.status !== 'pass') lines.push(`- **Fix:** ${c.fix} _(impact: ${c.impact}, effort: ${c.effort}${c.quickWin ? ', quick win' : ''})_`);
      lines.push('');
    }
  }
  lines.push('---');
  lines.push('');
  lines.push(`_${result.disclaimer}_`);
  lines.push('');
  return lines.join('\n');
}

module.exports = { toMarkdown };
