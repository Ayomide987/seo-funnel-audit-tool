# SEO & Funnel Audit Tool

**Portfolio lab project** (digital marketing + automation track) by **Ayomide Titus Alonge**, Ibadan, Nigeria.
Node.js built-ins only — **zero dependencies**, no CDN, no build step.

Paste a landing page's HTML (or enter a URL) plus an optional target keyword, and get:

- an **SEO score** and a **funnel/conversion score** (each /100, with bands),
- **35 checks**, every one explained: what was found, how to fix it, impact, effort,
- a **prioritised fix list, quick wins first**,
- downloadable **Markdown + JSON** audit reports.

> **Honest limits, up front:** this is a heuristic single-page audit. Scores do **not**
> predict Google rankings or revenue, and nothing here is a ranking guarantee.
> Real decisions need Search Console, analytics, a crawler and user testing.
> This tool's job is fast, explainable first-pass diagnosis — the same first pass
> I run before a deeper audit.

## Why I built it

In agency work the first client conversation is usually "why isn't this page
ranking / converting?" Answering that well means checking the same fundamentals
every time, in the same order, with fixes ranked by impact vs effort — not a
screenshot of a score with no explanation. This lab turns that checklist into
runnable, tested software, and proves it can tell a weak page from a strong one
(see fixture scores below).

## Demo results (fictional fixtures, actually run)

Two invented brands ship in `fixtures/` — a deliberately poor page and a strong
page — so anyone can verify the tool discriminates:

| Fixture | SEO | Funnel | Overall | Pass / Warn / Fail |
|---|---:|---:|---:|---|
| `poor-landing-page.html` ("QuickDeals Hub", fictional) | 26 | 16 | **21/100 (poor)** | 3 / 10 / 22 |
| `strong-landing-page.html` ("BrightPath Tutoring", fictional) | 100 | 96 | **98/100 (strong)** | 34 / 1 / 0 |

`AUDIT-REPORT.md` is the generated sample report for the poor fixture, labelled
fictional. Regenerate it any time with `npm run report`.

## Run it

```bash
npm start          # web UI + API on http://localhost:4178
npm test           # 31 tests, local fixtures only, no network
npm run report     # regenerate AUDIT-REPORT.md from the poor fixture
```

Requires Node ≥ 18. In the UI, load either fixture with one click, or paste
your own HTML / enter a URL and a target keyword.

API:

```bash
curl -X POST localhost:4178/api/audit -H 'content-type: application/json' \
  -d '{"url":"https://example.com/landing","keyword":"online tutoring"}'
# or {"html":"<!DOCTYPE html>…","url":"https://example.com/landing","keyword":"…"}
```

Response: scores, summary, all checks, prioritised fixes, and a ready-made
Markdown report. `knownPaths` (array of site paths) enables broken-internal-link
checking without crawling.

## Check catalogue (35 checks)

**SEO (21):** title presence · title length · meta description presence · meta
description length · canonical · robots meta (noindex guard) · Open Graph ·
Twitter card · single H1 · heading order · image alt coverage ·
internal/external link profile · broken internal links (against `knownPaths`) ·
JSON-LD structured data presence + parse · `lang` attribute · mobile viewport ·
favicon · URL slug quality · word count · readability estimate (Flesch) ·
target-keyword placement in title/H1/body.

**Funnel / conversion (14):** CTA presence · first-CTA position
(above-the-fold heuristic) · CTA copy clarity · form presence + field count ·
form field labels · trust signals (testimonials/reviews/ratings) · pricing
visible · offer clarity (price + guarantee/delivery) · contact route mentioned ·
tap-to-contact options (tel / mailto / WhatsApp) · analytics & pixel detection
(GA4 / GTM / Meta Pixel patterns) · page-weight estimate · render-blocking
resources in `<head>` · mobile viewport.

## Scoring method

Each check has a weight (e.g. CTA presence 12, favicon 3). Pass = full weight,
warn = half, fail = zero; category scores are normalised to /100, overall is
their mean. Bands: ≥85 strong, ≥65 fair, ≥45 weak, <45 poor. Fixes are sorted
by severity, then impact, then effort, with quick wins (non-low impact, low
effort) boosted — so the list reads like a work plan, not a dump.

**Where the method is weak (by design, and stated in every report):**
regex-based HTML parsing (not a full DOM); above-the-fold is a document-position
heuristic, not layout; page weight is HTML size + resource count, not a browser
waterfall; analytics detection is pattern matching — tags may exist but not
fire; trust/pricing detection reads copy, so it can be fooled; single page only,
no crawl, no Core Web Vitals, no backlink or Search Console data.

## Architecture

```
server.js            zero-dependency HTTP server (UI, /api/audit, /api/health)
src/audit.js         pure audit engine: auditHtml(html, {url, keyword, knownPaths})
src/fetchPage.js     optional live fetching: SSRF guard, timeout, size caps, redirect re-validation
src/report.js        Markdown report renderer
public/              web UI (no CDN, no framework)
fixtures/            poor + strong fictional landing pages
test/audit.test.js   31 node:test tests, fixtures only, zero network
scripts/             sample-report generator
```

The engine is a pure function over an HTML string, which is what makes it fully
testable offline and reusable from CLI, API or UI.

**SSRF guard:** live URL fetching rejects non-http(s) schemes, embedded
credentials, localhost/internal hostnames and private/reserved IPs (including
the cloud metadata address `169.254.169.254`), re-validates every redirect,
resolves DNS and rejects private results, and caps time (8 s), redirects (3)
and size (2 MB). `ALLOW_LOCALHOST=1` exists for local development only.
Known limit: DNS is checked before connecting, so a hostile resolver could
rebind in between (TOCTOU); production hardening would pin the resolved IP.

## Tests

31 tests, all passing, no external network: scoring bands and fixture
discrimination, every SEO and funnel check group, keyword placement, broken
links, JSON-LD parse failure, Markdown/JSON report generation, and the SSRF
guard (private IPs, metadata address, localhost rules, scheme/credential
rejection).

## Production next steps

- Real DOM parsing + headless-browser rendering (true fold, CLS/LCP, screenshots)
- Site crawl mode with sitemap support and internal-link graph
- Search Console / GA4 API integration so findings meet real query + conversion data
- Scheduled re-audits with score history and regression alerts
- IP-pinned fetching to close the DNS-rebinding gap; auth + rate limiting before any public deploy

## Interview talking points

- **Why heuristics, labelled as heuristics:** a fast explainable first pass beats a
  black-box score; every deduction carries its fix, impact and effort.
- **Discrimination as a test:** the fixtures prove the tool separates 21/100 from
  98/100 — a scoring tool that can't do that is decoration.
- **Security thinking in a marketing tool:** URL fetching is an SSRF surface;
  the guard, caps and redirect re-validation are deliberate, and the remaining
  TOCTOU limit is documented rather than hidden.
- **Zero dependencies:** the whole stack is Node built-ins, so it runs anywhere
  and every line is mine to explain.

---

*Lab project — built to demonstrate skill, not presented as client work.
Scores are diagnostic heuristics, not ranking or revenue guarantees.*
