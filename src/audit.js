'use strict';
/**
 * SEO & Funnel Audit Tool — core engine.
 * Node.js built-ins only. Heuristic checks over a single HTML document.
 * Scores are diagnostic aids, NOT a Google ranking prediction.
 */

function decodeEntities(s = '') {
  return String(s)
    .replace(/&amp;/gi, '&').replace(/&lt;/gi, '<').replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"').replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
}
function stripTags(html = '') {
  return decodeEntities(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ').trim();
}
function attrs(tag = '') {
  const out = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  let m; while ((m = re.exec(tag))) out[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? m[4] ?? '');
  // boolean attributes (defer, async, required…)
  for (const b of tag.replace(/<[^>\s]+/, '').matchAll(/\s(defer|async|required|checked|disabled|readonly)(?=[\s>])/gi))
    out[b[1].toLowerCase()] = '';
  return out;
}
function findTags(html, name) {
  const re = new RegExp(`<${name}\\b[^>]*>`, 'gi');
  return [...html.matchAll(re)].map(m => ({ raw: m[0], index: m.index, attrs: attrs(m[0]) }));
}
function metaContent(html, key, attrName = 'name') {
  for (const t of findTags(html, 'meta')) {
    if ((t.attrs[attrName] || '').toLowerCase() === key.toLowerCase()) return t.attrs.content || '';
  }
  return null;
}
function countSyllables(word) {
  word = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!word) return 0;
  if (word.length <= 3) return 1;
  const groups = word.replace(/(?:[^laeiouy]e|ed|es)$/, '').match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}
function readability(text) {
  const sentences = text.split(/[.!?]+/).map(s => s.trim()).filter(Boolean);
  const words = text.split(/\s+/).filter(Boolean);
  if (!sentences.length || !words.length) return { flesch: 0, avgSentenceWords: 0, words: 0, sentences: 0 };
  const syllables = words.reduce((a, w) => a + countSyllables(w), 0);
  const asl = words.length / sentences.length;
  const flesch = 206.835 - 1.015 * asl - 84.6 * (syllables / words.length);
  return { flesch: Math.round(flesch), avgSentenceWords: Math.round(asl * 10) / 10, words: words.length, sentences: sentences.length };
}

/**
 * Audit one HTML document.
 * options: { url, keyword, knownPaths } — knownPaths (array of paths like "/about")
 * enables broken-internal-link checking without any network access.
 */
function auditHtml(html, options = {}) {
  if (typeof html !== 'string' || !html.trim()) throw new Error('html must be a non-empty string');
  const url = options.url || '';
  const keyword = (options.keyword || '').trim().toLowerCase();
  const knownPaths = Array.isArray(options.knownPaths) ? new Set(options.knownPaths) : null;
  const checks = [];
  const add = (category, id, title, weight, status, detail, fix, impact, effort) =>
    checks.push({ category, id, title, weight, status, detail, fix, impact, effort,
      quickWin: status !== 'pass' && impact !== 'low' && effort === 'low' });

  const text = stripTags(html);
  const lowerText = text.toLowerCase();
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]) : '';
  const description = metaContent(html, 'description');
  const robots = metaContent(html, 'robots');
  const viewport = metaContent(html, 'viewport');
  const headings = [...html.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)]
    .map(m => ({ level: +m[1], text: stripTags(m[2]), index: m.index }));
  const h1s = headings.filter(h => h.level === 1);
  const images = findTags(html, 'img');
  const anchors = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)]
    .map(m => ({ attrs: attrs(m[1]), text: stripTags(m[2]), index: m.index }));
  const links = anchors.map(a => a.attrs.href || '').filter(Boolean);
  let origin = null; try { origin = url ? new URL(url).origin : null; } catch { /* invalid url handled by slug check */ }
  const isInternal = href => href.startsWith('/') || href.startsWith('#') || href.startsWith('.') ||
    (origin && href.startsWith(origin)) || (!/^[a-z][a-z0-9+.-]*:/i.test(href));
  const internalLinks = links.filter(h => isInternal(h) && !h.startsWith('#'));
  const externalLinks = links.filter(h => /^https?:\/\//i.test(h) && !(origin && h.startsWith(origin)));

  /* ---------------- SEO ---------------- */
  add('seo', 'title-presence', 'Title tag present', 8, title ? 'pass' : 'fail',
    title ? `Title: "${title}"` : 'No <title> tag found.',
    'Add a unique, descriptive <title> to every page.', 'high', 'low');
  add('seo', 'title-length', 'Title length (30–60 chars)', 5,
    !title ? 'fail' : (title.length >= 30 && title.length <= 60 ? 'pass' : (title.length >= 15 && title.length <= 70 ? 'warn' : 'fail')),
    title ? `${title.length} characters.` : 'No title to measure.',
    'Aim for 30–60 characters so the title is descriptive and rarely truncated in results.', 'medium', 'low');
  add('seo', 'meta-description', 'Meta description present', 8, description ? 'pass' : 'fail',
    description ? 'Meta description found.' : 'No meta description found.',
    'Add a meta description that sells the click: benefit, proof, call to action.', 'high', 'low');
  add('seo', 'meta-description-length', 'Meta description length (120–160 chars)', 5,
    !description ? 'fail' : (description.length >= 120 && description.length <= 160 ? 'pass' : (description.length >= 70 && description.length <= 180 ? 'warn' : 'fail')),
    description ? `${description.length} characters.` : 'No meta description to measure.',
    'Aim for 120–160 characters.', 'medium', 'low');

  const canonical = findTags(html, 'link').find(t => (t.attrs.rel || '').toLowerCase() === 'canonical');
  add('seo', 'canonical', 'Canonical URL declared', 5, canonical?.attrs.href ? 'pass' : 'warn',
    canonical?.attrs.href ? `Canonical: ${canonical.attrs.href}` : 'No rel="canonical" link found.',
    'Add a self-referencing canonical to prevent duplicate-URL dilution.', 'medium', 'low');
  add('seo', 'robots-meta', 'Robots meta does not block indexing', 4,
    robots && /noindex/i.test(robots) ? 'fail' : 'pass',
    robots ? `robots: "${robots}"` : 'No robots meta (indexable by default).',
    'Remove noindex from pages you want in search results.', 'high', 'low');

  const og = ['og:title', 'og:description', 'og:image'].map(k => metaContent(html, k, 'property'));
  const ogCount = og.filter(Boolean).length;
  add('seo', 'open-graph', 'Open Graph tags (title, description, image)', 6,
    ogCount === 3 ? 'pass' : ogCount > 0 ? 'warn' : 'fail',
    `${ogCount}/3 Open Graph tags present.`,
    'Add og:title, og:description and og:image so shared links look deliberate.', 'medium', 'low');
  const twitter = metaContent(html, 'twitter:card');
  add('seo', 'twitter-card', 'Twitter/X card tag', 3, twitter ? 'pass' : 'warn',
    twitter ? `twitter:card = "${twitter}"` : 'No twitter:card meta found.',
    'Add twitter:card (summary_large_image) for richer link previews.', 'low', 'low');

  add('seo', 'single-h1', 'Exactly one H1', 8, h1s.length === 1 ? 'pass' : 'fail',
    `${h1s.length} H1 heading(s) found${h1s.length ? `: "${h1s.map(h => h.text).join(' | ')}"` : ''}.`,
    'Use one H1 that states the page topic; demote the rest to H2/H3.', 'high', 'low');
  let orderOk = headings.length > 0, prev = 0;
  for (const h of headings) { if (prev && h.level > prev + 1) orderOk = false; prev = h.level; }
  add('seo', 'heading-order', 'Heading order (no skipped levels)', 5,
    !headings.length ? 'fail' : orderOk ? 'pass' : 'warn',
    headings.length ? `Heading sequence: ${headings.map(h => 'H' + h.level).join(' → ')}` : 'No headings found.',
    'Nest headings in order (H1 → H2 → H3) without skipping levels.', 'medium', 'low');

  const altCount = images.filter(i => (i.attrs.alt || '').trim()).length;
  const altPct = images.length ? Math.round(100 * altCount / images.length) : 100;
  add('seo', 'image-alt', 'Image alt text coverage', 7,
    !images.length ? 'warn' : altPct === 100 ? 'pass' : altPct >= 60 ? 'warn' : 'fail',
    images.length ? `${altCount}/${images.length} images have alt text (${altPct}%).` : 'No images found.',
    'Give every meaningful image descriptive alt text; use alt="" only for decoration.', 'medium', 'medium');

  add('seo', 'link-profile', 'Internal / external link profile', 5,
    internalLinks.length >= 3 ? 'pass' : internalLinks.length >= 1 ? 'warn' : 'fail',
    `${internalLinks.length} internal, ${externalLinks.length} external link(s).`,
    'Link to at least 3 relevant internal pages with descriptive anchor text.', 'medium', 'medium');

  if (knownPaths) {
    const broken = internalLinks.filter(href => {
      let path = href.split('#')[0].split('?')[0];
      if (origin && path.startsWith(origin)) path = path.slice(origin.length) || '/';
      if (!path.startsWith('/')) path = '/' + path.replace(/^\.\//, '');
      return path && !knownPaths.has(path);
    });
    add('seo', 'broken-links', 'Broken internal links (fixture check)', 5,
      broken.length === 0 ? 'pass' : 'fail',
      broken.length ? `Broken internal link(s): ${[...new Set(broken)].join(', ')}` : 'No broken internal links against the known-path list.',
      'Fix or remove links that point to pages that do not exist.', 'high', 'low');
  } else {
    add('seo', 'broken-links', 'Broken internal links (fixture check)', 5, 'warn',
      'Not checked: no known-path list supplied (live link crawling is out of scope for this lab).',
      'Run a crawler (or supply knownPaths) to verify internal links resolve.', 'medium', 'medium');
  }

  const ldBlocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  let ldValid = 0, ldTypes = [];
  for (const b of ldBlocks) {
    try { const j = JSON.parse(b[1]); ldValid++; if (j['@type']) ldTypes.push(j['@type']); } catch { /* invalid JSON-LD */ }
  }
  add('seo', 'structured-data', 'Structured data (JSON-LD) present and valid', 5,
    ldValid ? 'pass' : ldBlocks.length ? 'fail' : 'warn',
    ldBlocks.length ? `${ldValid}/${ldBlocks.length} JSON-LD block(s) parse${ldTypes.length ? ` (types: ${ldTypes.join(', ')})` : ''}.` : 'No JSON-LD structured data found.',
    'Add valid JSON-LD (Organization, Product, FAQ, LocalBusiness…) matching visible content.', 'medium', 'medium');

  const htmlTag = html.match(/<html\b[^>]*>/i);
  const lang = htmlTag ? attrs(htmlTag[0]).lang : null;
  add('seo', 'lang', 'HTML lang attribute', 3, lang ? 'pass' : 'warn',
    lang ? `lang="${lang}"` : 'No lang attribute on <html>.',
    'Declare the page language, e.g. <html lang="en">.', 'low', 'low');
  add('seo', 'viewport', 'Mobile viewport meta', 4,
    viewport && /width\s*=\s*device-width/i.test(viewport) ? 'pass' : 'fail',
    viewport ? `viewport: "${viewport}"` : 'No viewport meta found.',
    'Add <meta name="viewport" content="width=device-width, initial-scale=1">.', 'high', 'low');
  const favicon = findTags(html, 'link').some(t => /icon/i.test(t.attrs.rel || ''));
  add('seo', 'favicon', 'Favicon declared', 3, favicon ? 'pass' : 'warn',
    favicon ? 'Favicon link found.' : 'No favicon link found.',
    'Add a favicon; it appears in tabs, bookmarks and some search results.', 'low', 'low');

  let slugStatus = 'warn', slugDetail = 'No URL supplied, slug not assessed.';
  if (url) {
    try {
      const u = new URL(url);
      const path = u.pathname;
      const issues = [];
      if (/[A-Z]/.test(path)) issues.push('uppercase letters');
      if (/_/.test(path)) issues.push('underscores');
      if (path.length > 60) issues.push('very long path');
      if (u.search) issues.push('query string');
      if (/\.(html?|php|aspx)$/i.test(path)) issues.push('file extension');
      if (path === '/' ) issues.push('homepage slug (neutral)');
      slugStatus = issues.length === 0 ? 'pass' : issues.length === 1 ? 'warn' : 'fail';
      if (path === '/' && issues.length === 1) slugStatus = 'pass';
      slugDetail = `Path "${path}"${issues.length ? ` — issues: ${issues.join(', ')}` : ' — clean, readable slug.'}`;
    } catch { slugStatus = 'fail'; slugDetail = `URL "${url}" could not be parsed.`; }
  }
  add('seo', 'url-slug', 'URL slug quality', 4, slugStatus, slugDetail,
    'Use short, lowercase, hyphenated, descriptive slugs without query strings.', 'medium', 'medium');

  const read = readability(text);
  add('seo', 'word-count', 'Content depth (word count)', 5,
    read.words >= 300 ? 'pass' : read.words >= 150 ? 'warn' : 'fail',
    `${read.words} words of visible text.`,
    'Landing pages that rank and convert usually explain the offer in 300+ words.', 'medium', 'medium');
  add('seo', 'readability', 'Readability estimate (Flesch)', 3,
    read.flesch >= 60 ? 'pass' : read.flesch >= 45 ? 'warn' : 'fail',
    `Flesch reading ease ≈ ${read.flesch}, average sentence ${read.avgSentenceWords} words (estimate from visible text).`,
    'Shorten sentences and prefer plain words; aim for Flesch 60+ for general audiences.', 'low', 'medium');

  if (keyword) {
    const inTitle = title.toLowerCase().includes(keyword);
    const inH1 = h1s.some(h => h.text.toLowerCase().includes(keyword));
    const inBody = lowerText.includes(keyword);
    add('seo', 'keyword-placement', `Target keyword "${keyword}" placement`, 6,
      inTitle && inH1 ? 'pass' : (inTitle || inH1 || inBody) ? 'warn' : 'fail',
      `In title: ${inTitle ? 'yes' : 'no'} · in H1: ${inH1 ? 'yes' : 'no'} · in body: ${inBody ? 'yes' : 'no'}.`,
      'Use the target keyword naturally in the title and H1; do not stuff it.', 'high', 'low');
  }

  /* ---------------- Funnel / conversion ---------------- */
  const ctaWords = /\b(get|start|book|buy|order|join|sign up|subscribe|download|try|claim|apply|request|schedule|chat|call|shop|enrol|enroll|register|quote)\b/i;
  const buttons = [...html.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/gi)]
    .map(m => ({ text: stripTags(m[1]), index: m.index }));
  const submitInputs = findTags(html, 'input').filter(t => /submit|button/i.test(t.attrs.type || ''))
    .map(t => ({ text: t.attrs.value || '', index: t.index }));
  const ctaAnchors = anchors.filter(a =>
    ctaWords.test(a.text) || /btn|button|cta/i.test(a.attrs.class || ''));
  const ctas = [...ctaAnchors, ...buttons, ...submitInputs].sort((a, b) => a.index - b.index);
  add('funnel', 'cta-presence', 'Call to action present', 12,
    ctas.length >= 2 ? 'pass' : ctas.length === 1 ? 'warn' : 'fail',
    `${ctas.length} CTA element(s) detected${ctas.length ? `: "${ctas.slice(0, 3).map(c => c.text).join('", "')}"` : ''}.`,
    'Add a clear primary CTA, repeated after each major section.', 'high', 'low');
  const firstCtaRatio = ctas.length ? ctas[0].index / html.length : 1;
  add('funnel', 'cta-above-fold', 'First CTA position (above-the-fold heuristic)', 10,
    !ctas.length ? 'fail' : firstCtaRatio <= 0.25 ? 'pass' : firstCtaRatio <= 0.5 ? 'warn' : 'fail',
    ctas.length ? `First CTA appears at ${Math.round(firstCtaRatio * 100)}% of the document (heuristic for above-the-fold; real fold depends on layout/CSS).` : 'No CTA found.',
    'Put the primary CTA in the hero, visible without scrolling.', 'high', 'low');
  const vague = ctas.filter(c => /^(click here|here|submit|more|learn more)$/i.test(c.text.trim()));
  add('funnel', 'cta-clarity', 'CTA copy clarity', 6,
    !ctas.length ? 'fail' : vague.length === 0 ? 'pass' : vague.length < ctas.length ? 'warn' : 'fail',
    ctas.length ? `${vague.length}/${ctas.length} CTA(s) use vague copy ("click here", "submit"…).` : 'No CTA copy to assess.',
    'Name the outcome: "Book my free audit", not "Submit".', 'medium', 'low');

  const forms = [...html.matchAll(/<form\b[^>]*>([\s\S]*?)<\/form>/gi)].map(m => m[1]);
  const fields = forms.flatMap(f => [
    ...findTags(f, 'input').filter(t => !/hidden|submit|button/i.test(t.attrs.type || 'text')),
    ...findTags(f, 'select'), ...findTags(f, 'textarea')]);
  add('funnel', 'form-fields', 'Form presence and field count', 8,
    !forms.length ? 'warn' : fields.length <= 5 ? 'pass' : fields.length <= 8 ? 'warn' : 'fail',
    forms.length ? `${forms.length} form(s), ${fields.length} input field(s).` : 'No form found (fine for click-to-call pages; a gap for lead gen).',
    'Ask only for what you need now — 5 fields or fewer for a first conversion.', 'high', 'medium');
  const labelFors = new Set(findTags(html, 'label').map(t => t.attrs.for).filter(Boolean));
  const labelled = fields.filter(f =>
    (f.attrs.id && labelFors.has(f.attrs.id)) || f.attrs['aria-label'] || f.attrs.placeholder);
  const labelPct = fields.length ? Math.round(100 * labelled.length / fields.length) : 100;
  add('funnel', 'form-labels', 'Form field labels', 8,
    !fields.length ? 'warn' : labelPct === 100 ? 'pass' : labelPct >= 60 ? 'warn' : 'fail',
    fields.length ? `${labelled.length}/${fields.length} fields have a label/aria-label/placeholder (${labelPct}%).` : 'No form fields to label.',
    'Label every field visibly; placeholders alone disappear while typing.', 'medium', 'low');

  const trustSignals = [
    [/testimonial|what (our )?(customers|clients|students) say/i, 'testimonials section'],
    [/★|⭐|\b\d(\.\d)?\s*\/\s*5\b|\b\d(\.\d)? stars?\b/i, 'star rating'],
    [/\breviews?\b/i, 'reviews mention'],
    [/\b(trusted by|clients include|as featured)\b/i, 'trusted-by claim'],
  ].filter(([re]) => re.test(text) || re.test(html)).map(([, n]) => n);
  add('funnel', 'trust-signals', 'Trust signals (testimonials / reviews / ratings)', 10,
    trustSignals.length >= 2 ? 'pass' : trustSignals.length === 1 ? 'warn' : 'fail',
    trustSignals.length ? `Detected: ${trustSignals.join(', ')}.` : 'No testimonials, reviews or ratings detected.',
    'Add real testimonials with names/photos and a review rating near the CTA.', 'high', 'medium');

  const hasPrice = /(₦|\$|£|€)\s?[\d,]+|\b\d[\d,]*\s?(NGN|USD|GBP|EUR)\b|\bper month\b|\/mo\b/i.test(text);
  add('funnel', 'pricing', 'Pricing visible', 8, hasPrice ? 'pass' : 'warn',
    hasPrice ? 'A price was detected in the copy.' : 'No price detected (may be intentional for quote-based offers).',
    'Show a price or a clear "from" price; hidden pricing leaks ready buyers.', 'high', 'low');
  const guarantee = /guarantee|money[- ]back|refund/i.test(text);
  const shipping = /free (shipping|delivery)|delivery|shipping/i.test(text);
  add('funnel', 'offer-clarity', 'Offer clarity (price + guarantee/delivery)', 8,
    hasPrice && (guarantee || shipping) ? 'pass' : hasPrice || guarantee || shipping ? 'warn' : 'fail',
    `Price: ${hasPrice ? 'yes' : 'no'} · guarantee/refund: ${guarantee ? 'yes' : 'no'} · delivery/shipping: ${shipping ? 'yes' : 'no'}.`,
    'State price, what happens next, and a guarantee or delivery terms beside the CTA.', 'high', 'low');

  const contactMention = /\bcontact\b|@[\w.-]+\.[a-z]{2,}/i.test(text);
  add('funnel', 'contact-presence', 'Contact route mentioned', 6, contactMention ? 'pass' : 'fail',
    contactMention ? 'Contact wording/email detected.' : 'No contact wording or email detected.',
    'Give visitors a visible way to reach a human.', 'medium', 'low');
  const contactOptions = [
    [/href=["']tel:/i, 'phone (tel:)'], [/href=["']mailto:/i, 'email (mailto:)'],
    [/wa\.me|api\.whatsapp\.com|whatsapp/i, 'WhatsApp'],
  ].filter(([re]) => re.test(html)).map(([, n]) => n);
  add('funnel', 'contact-options', 'Tap-to-contact options (call / email / WhatsApp)', 8,
    contactOptions.length >= 2 ? 'pass' : contactOptions.length === 1 ? 'warn' : 'fail',
    contactOptions.length ? `Detected: ${contactOptions.join(', ')}.` : 'No tel:, mailto: or WhatsApp links found.',
    'Add tap-to-call and WhatsApp links — most local traffic is mobile.', 'high', 'low');

  const analytics = [
    [/gtag\(|G-[A-Z0-9]{6,}/, 'GA4'], [/GTM-[A-Z0-9]+|googletagmanager/i, 'Google Tag Manager'],
    [/fbq\(|connect\.facebook\.net/i, 'Meta Pixel'], [/hotjar|clarity\.ms|plausible/i, 'session/analytics tool'],
  ].filter(([re]) => re.test(html)).map(([, n]) => n);
  add('funnel', 'analytics', 'Analytics / pixel tags detected', 8,
    analytics.length >= 2 ? 'pass' : analytics.length === 1 ? 'warn' : 'fail',
    analytics.length ? `Detected: ${analytics.join(', ')} (pattern match only; firing not verified).` : 'No GA4/GTM/Meta Pixel patterns found — conversions are unmeasurable.',
    'Install GA4 + GTM (and Meta Pixel if running ads) and verify events fire.', 'high', 'medium');

  const bytes = Buffer.byteLength(html, 'utf8');
  const resourceRefs = findTags(html, 'img').length + findTags(html, 'script').length + findTags(html, 'link').length;
  add('funnel', 'page-weight', 'Page weight estimate (HTML size)', 8,
    bytes <= 150_000 ? 'pass' : bytes <= 400_000 ? 'warn' : 'fail',
    `HTML is ${(bytes / 1024).toFixed(1)} KB with ${resourceRefs} referenced resource(s). Full weight needs a browser waterfall — this is an estimate.`,
    'Keep HTML lean; compress images and defer non-critical assets.', 'medium', 'medium');
  const head = (html.match(/<head[^>]*>([\s\S]*?)<\/head>/i) || [, ''])[1];
  const blockingScripts = findTags(head, 'script').filter(t => !('defer' in t.attrs) && !('async' in t.attrs) && t.attrs.src);
  const stylesheets = findTags(head, 'link').filter(t => /stylesheet/i.test(t.attrs.rel || ''));
  const blocking = blockingScripts.length + stylesheets.length;
  add('funnel', 'render-blocking', 'Render-blocking resources in <head>', 6,
    blocking <= 2 ? 'pass' : blocking <= 5 ? 'warn' : 'fail',
    `${blockingScripts.length} blocking script(s) + ${stylesheets.length} stylesheet(s) in <head>.`,
    'Defer/async scripts, inline critical CSS, and drop unused libraries.', 'medium', 'medium');
  add('funnel', 'mobile-viewport', 'Mobile-ready viewport', 6,
    viewport && /width\s*=\s*device-width/i.test(viewport) ? 'pass' : 'fail',
    viewport ? `viewport: "${viewport}"` : 'No mobile viewport — page will zoom out on phones.',
    'Add the device-width viewport and test tap targets on a real phone.', 'high', 'low');

  const score = cat => {
    const list = checks.filter(c => c.category === cat);
    const max = list.reduce((a, c) => a + c.weight, 0);
    const got = list.reduce((a, c) => a + c.weight * (c.status === 'pass' ? 1 : c.status === 'warn' ? 0.5 : 0), 0);
    return Math.round(100 * got / max);
  };
  const seoScore = score('seo'), funnelScore = score('funnel');
  const overall = Math.round((seoScore + funnelScore) / 2);
  const band = s => s >= 85 ? 'strong' : s >= 65 ? 'fair' : s >= 45 ? 'weak' : 'poor';

  const priorityRank = c => {
    const impact = { high: 0, medium: 1, low: 2 }[c.impact];
    const effort = { low: 0, medium: 1, high: 2 }[c.effort];
    const severity = c.status === 'fail' ? 0 : 1;
    return severity * 100 + impact * 10 + effort - (c.quickWin ? 5 : 0);
  };
  const fixes = checks.filter(c => c.status !== 'pass').sort((a, b) => priorityRank(a) - priorityRank(b));

  return {
    tool: 'seo-funnel-audit-tool', version: '1.0.0', lab: true,
    auditedAt: new Date().toISOString(),
    url: url || null, keyword: keyword || null,
    scores: { seo: seoScore, funnel: funnelScore, overall,
      bands: { seo: band(seoScore), funnel: band(funnelScore), overall: band(overall) } },
    summary: {
      checksRun: checks.length,
      pass: checks.filter(c => c.status === 'pass').length,
      warn: checks.filter(c => c.status === 'warn').length,
      fail: checks.filter(c => c.status === 'fail').length,
      words: read.words, htmlBytes: bytes,
      internalLinks: internalLinks.length, externalLinks: externalLinks.length,
      images: images.length, ctas: ctas.length,
    },
    prioritisedFixes: fixes,
    checks,
    disclaimer: 'Heuristic single-page audit. Scores do not predict Google rankings or revenue; verify with Search Console, analytics and real user testing.',
  };
}

module.exports = { auditHtml, stripTags, readability };
