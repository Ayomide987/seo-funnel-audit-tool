# SEO & Funnel Audit Report

> FICTIONAL SAMPLE — "QuickDeals Hub" is an invented brand and this page was built to fail checks. Generated locally from fixtures/poor-landing-page.html with `npm run report`. Not a real client audit.

- **URL:** https://example.com/PAGE_123.html?ref=x
- **Target keyword:** "online tutoring"
- **Audited:** 2026-12-23T11:58:27.454Z
- **Tool:** seo-funnel-audit-tool v1.0.0 (portfolio lab by Ayomide Titus Alonge)

## Scores

| Area | Score | Band |
|---|---:|---|
| SEO | 26/100 | poor |
| Funnel / conversion | 16/100 | poor |
| **Overall** | **21/100** | **poor** |

35 checks run — 3 pass, 10 warn, 22 fail. 86 words, 2 internal / 1 external links, 3 images, 1 CTA(s).

## Prioritised fixes (quick wins first)

| # | Fix | Area | Status | Impact | Effort | Quick win |
|---:|---|---|---|---|---|---|
| 1 | **Meta description present** — Add a meta description that sells the click: benefit, proof, call to action. | seo | fail | high | low | yes |
| 2 | **Exactly one H1** — Use one H1 that states the page topic; demote the rest to H2/H3. | seo | fail | high | low | yes |
| 3 | **Broken internal links (fixture check)** — Fix or remove links that point to pages that do not exist. | seo | fail | high | low | yes |
| 4 | **Mobile viewport meta** — Add <meta name="viewport" content="width=device-width, initial-scale=1">. | seo | fail | high | low | yes |
| 5 | **Target keyword "online tutoring" placement** — Use the target keyword naturally in the title and H1; do not stuff it. | seo | fail | high | low | yes |
| 6 | **First CTA position (above-the-fold heuristic)** — Put the primary CTA in the hero, visible without scrolling. | funnel | fail | high | low | yes |
| 7 | **Offer clarity (price + guarantee/delivery)** — State price, what happens next, and a guarantee or delivery terms beside the CTA. | funnel | fail | high | low | yes |
| 8 | **Tap-to-contact options (call / email / WhatsApp)** — Add tap-to-call and WhatsApp links — most local traffic is mobile. | funnel | fail | high | low | yes |
| 9 | **Mobile-ready viewport** — Add the device-width viewport and test tap targets on a real phone. | funnel | fail | high | low | yes |
| 10 | **Form presence and field count** — Ask only for what you need now — 5 fields or fewer for a first conversion. | funnel | fail | high | medium | no |
| 11 | **Trust signals (testimonials / reviews / ratings)** — Add real testimonials with names/photos and a review rating near the CTA. | funnel | fail | high | medium | no |
| 12 | **Analytics / pixel tags detected** — Install GA4 + GTM (and Meta Pixel if running ads) and verify events fire. | funnel | fail | high | medium | no |
| 13 | **Title length (30–60 chars)** — Aim for 30–60 characters so the title is descriptive and rarely truncated in results. | seo | fail | medium | low | yes |
| 14 | **Meta description length (120–160 chars)** — Aim for 120–160 characters. | seo | fail | medium | low | yes |
| 15 | **Open Graph tags (title, description, image)** — Add og:title, og:description and og:image so shared links look deliberate. | seo | fail | medium | low | yes |
| 16 | **CTA copy clarity** — Name the outcome: "Book my free audit", not "Submit". | funnel | fail | medium | low | yes |
| 17 | **Form field labels** — Label every field visibly; placeholders alone disappear while typing. | funnel | fail | medium | low | yes |
| 18 | **Contact route mentioned** — Give visitors a visible way to reach a human. | funnel | fail | medium | low | yes |
| 19 | **Image alt text coverage** — Give every meaningful image descriptive alt text; use alt="" only for decoration. | seo | fail | medium | medium | no |
| 20 | **URL slug quality** — Use short, lowercase, hyphenated, descriptive slugs without query strings. | seo | fail | medium | medium | no |
| 21 | **Content depth (word count)** — Landing pages that rank and convert usually explain the offer in 300+ words. | seo | fail | medium | medium | no |
| 22 | **Render-blocking resources in <head>** — Defer/async scripts, inline critical CSS, and drop unused libraries. | funnel | fail | medium | medium | no |
| 23 | **Call to action present** — Add a clear primary CTA, repeated after each major section. | funnel | warn | high | low | yes |
| 24 | **Pricing visible** — Show a price or a clear "from" price; hidden pricing leaks ready buyers. | funnel | warn | high | low | yes |
| 25 | **Canonical URL declared** — Add a self-referencing canonical to prevent duplicate-URL dilution. | seo | warn | medium | low | yes |
| 26 | **Heading order (no skipped levels)** — Nest headings in order (H1 → H2 → H3) without skipping levels. | seo | warn | medium | low | yes |
| 27 | **Internal / external link profile** — Link to at least 3 relevant internal pages with descriptive anchor text. | seo | warn | medium | medium | no |
| 28 | **Structured data (JSON-LD) present and valid** — Add valid JSON-LD (Organization, Product, FAQ, LocalBusiness…) matching visible content. | seo | warn | medium | medium | no |
| 29 | **Twitter/X card tag** — Add twitter:card (summary_large_image) for richer link previews. | seo | warn | low | low | no |
| 30 | **HTML lang attribute** — Declare the page language, e.g. <html lang="en">. | seo | warn | low | low | no |
| 31 | **Favicon declared** — Add a favicon; it appears in tabs, bookmarks and some search results. | seo | warn | low | low | no |
| 32 | **Readability estimate (Flesch)** — Shorten sentences and prefer plain words; aim for Flesch 60+ for general audiences. | seo | warn | low | medium | no |

## SEO checks in detail

### ✅ Title tag present — PASS (weight 8)

- **Found:** Title: "Home"

### ❌ Title length (30–60 chars) — FAIL (weight 5)

- **Found:** 4 characters.
- **Fix:** Aim for 30–60 characters so the title is descriptive and rarely truncated in results. _(impact: medium, effort: low, quick win)_

### ❌ Meta description present — FAIL (weight 8)

- **Found:** No meta description found.
- **Fix:** Add a meta description that sells the click: benefit, proof, call to action. _(impact: high, effort: low, quick win)_

### ❌ Meta description length (120–160 chars) — FAIL (weight 5)

- **Found:** No meta description to measure.
- **Fix:** Aim for 120–160 characters. _(impact: medium, effort: low, quick win)_

### ⚠️ Canonical URL declared — WARN (weight 5)

- **Found:** No rel="canonical" link found.
- **Fix:** Add a self-referencing canonical to prevent duplicate-URL dilution. _(impact: medium, effort: low, quick win)_

### ✅ Robots meta does not block indexing — PASS (weight 4)

- **Found:** No robots meta (indexable by default).

### ❌ Open Graph tags (title, description, image) — FAIL (weight 6)

- **Found:** 0/3 Open Graph tags present.
- **Fix:** Add og:title, og:description and og:image so shared links look deliberate. _(impact: medium, effort: low, quick win)_

### ⚠️ Twitter/X card tag — WARN (weight 3)

- **Found:** No twitter:card meta found.
- **Fix:** Add twitter:card (summary_large_image) for richer link previews. _(impact: low, effort: low)_

### ❌ Exactly one H1 — FAIL (weight 8)

- **Found:** 2 H1 heading(s) found: "Welcome to our website | Best deals!!!".
- **Fix:** Use one H1 that states the page topic; demote the rest to H2/H3. _(impact: high, effort: low, quick win)_

### ⚠️ Heading order (no skipped levels) — WARN (weight 5)

- **Found:** Heading sequence: H1 → H1 → H4
- **Fix:** Nest headings in order (H1 → H2 → H3) without skipping levels. _(impact: medium, effort: low, quick win)_

### ❌ Image alt text coverage — FAIL (weight 7)

- **Found:** 0/3 images have alt text (0%).
- **Fix:** Give every meaningful image descriptive alt text; use alt="" only for decoration. _(impact: medium, effort: medium)_

### ⚠️ Internal / external link profile — WARN (weight 5)

- **Found:** 2 internal, 1 external link(s).
- **Fix:** Link to at least 3 relevant internal pages with descriptive anchor text. _(impact: medium, effort: medium)_

### ❌ Broken internal links (fixture check) — FAIL (weight 5)

- **Found:** Broken internal link(s): /old-page, /missing-offer
- **Fix:** Fix or remove links that point to pages that do not exist. _(impact: high, effort: low, quick win)_

### ⚠️ Structured data (JSON-LD) present and valid — WARN (weight 5)

- **Found:** No JSON-LD structured data found.
- **Fix:** Add valid JSON-LD (Organization, Product, FAQ, LocalBusiness…) matching visible content. _(impact: medium, effort: medium)_

### ⚠️ HTML lang attribute — WARN (weight 3)

- **Found:** No lang attribute on <html>.
- **Fix:** Declare the page language, e.g. <html lang="en">. _(impact: low, effort: low)_

### ❌ Mobile viewport meta — FAIL (weight 4)

- **Found:** No viewport meta found.
- **Fix:** Add <meta name="viewport" content="width=device-width, initial-scale=1">. _(impact: high, effort: low, quick win)_

### ⚠️ Favicon declared — WARN (weight 3)

- **Found:** No favicon link found.
- **Fix:** Add a favicon; it appears in tabs, bookmarks and some search results. _(impact: low, effort: low)_

### ❌ URL slug quality — FAIL (weight 4)

- **Found:** Path "/PAGE_123.html" — issues: uppercase letters, underscores, query string, file extension
- **Fix:** Use short, lowercase, hyphenated, descriptive slugs without query strings. _(impact: medium, effort: medium)_

### ❌ Content depth (word count) — FAIL (weight 5)

- **Found:** 86 words of visible text.
- **Fix:** Landing pages that rank and convert usually explain the offer in 300+ words. _(impact: medium, effort: medium)_

### ⚠️ Readability estimate (Flesch) — WARN (weight 3)

- **Found:** Flesch reading ease ≈ 49, average sentence 12.3 words (estimate from visible text).
- **Fix:** Shorten sentences and prefer plain words; aim for Flesch 60+ for general audiences. _(impact: low, effort: medium)_

### ❌ Target keyword "online tutoring" placement — FAIL (weight 6)

- **Found:** In title: no · in H1: no · in body: no.
- **Fix:** Use the target keyword naturally in the title and H1; do not stuff it. _(impact: high, effort: low, quick win)_

## Funnel / conversion checks in detail

### ⚠️ Call to action present — WARN (weight 12)

- **Found:** 1 CTA element(s) detected: "Submit".
- **Fix:** Add a clear primary CTA, repeated after each major section. _(impact: high, effort: low, quick win)_

### ❌ First CTA position (above-the-fold heuristic) — FAIL (weight 10)

- **Found:** First CTA appears at 93% of the document (heuristic for above-the-fold; real fold depends on layout/CSS).
- **Fix:** Put the primary CTA in the hero, visible without scrolling. _(impact: high, effort: low, quick win)_

### ❌ CTA copy clarity — FAIL (weight 6)

- **Found:** 1/1 CTA(s) use vague copy ("click here", "submit"…).
- **Fix:** Name the outcome: "Book my free audit", not "Submit". _(impact: medium, effort: low, quick win)_

### ❌ Form presence and field count — FAIL (weight 8)

- **Found:** 1 form(s), 10 input field(s).
- **Fix:** Ask only for what you need now — 5 fields or fewer for a first conversion. _(impact: high, effort: medium)_

### ❌ Form field labels — FAIL (weight 8)

- **Found:** 0/10 fields have a label/aria-label/placeholder (0%).
- **Fix:** Label every field visibly; placeholders alone disappear while typing. _(impact: medium, effort: low, quick win)_

### ❌ Trust signals (testimonials / reviews / ratings) — FAIL (weight 10)

- **Found:** No testimonials, reviews or ratings detected.
- **Fix:** Add real testimonials with names/photos and a review rating near the CTA. _(impact: high, effort: medium)_

### ⚠️ Pricing visible — WARN (weight 8)

- **Found:** No price detected (may be intentional for quote-based offers).
- **Fix:** Show a price or a clear "from" price; hidden pricing leaks ready buyers. _(impact: high, effort: low, quick win)_

### ❌ Offer clarity (price + guarantee/delivery) — FAIL (weight 8)

- **Found:** Price: no · guarantee/refund: no · delivery/shipping: no.
- **Fix:** State price, what happens next, and a guarantee or delivery terms beside the CTA. _(impact: high, effort: low, quick win)_

### ❌ Contact route mentioned — FAIL (weight 6)

- **Found:** No contact wording or email detected.
- **Fix:** Give visitors a visible way to reach a human. _(impact: medium, effort: low, quick win)_

### ❌ Tap-to-contact options (call / email / WhatsApp) — FAIL (weight 8)

- **Found:** No tel:, mailto: or WhatsApp links found.
- **Fix:** Add tap-to-call and WhatsApp links — most local traffic is mobile. _(impact: high, effort: low, quick win)_

### ❌ Analytics / pixel tags detected — FAIL (weight 8)

- **Found:** No GA4/GTM/Meta Pixel patterns found — conversions are unmeasurable.
- **Fix:** Install GA4 + GTM (and Meta Pixel if running ads) and verify events fire. _(impact: high, effort: medium)_

### ✅ Page weight estimate (HTML size) — PASS (weight 8)

- **Found:** HTML is 1.6 KB with 10 referenced resource(s). Full weight needs a browser waterfall — this is an estimate.

### ❌ Render-blocking resources in <head> — FAIL (weight 6)

- **Found:** 4 blocking script(s) + 3 stylesheet(s) in <head>.
- **Fix:** Defer/async scripts, inline critical CSS, and drop unused libraries. _(impact: medium, effort: medium)_

### ❌ Mobile-ready viewport — FAIL (weight 6)

- **Found:** No mobile viewport — page will zoom out on phones.
- **Fix:** Add the device-width viewport and test tap targets on a real phone. _(impact: high, effort: low, quick win)_

---

_Heuristic single-page audit. Scores do not predict Google rankings or revenue; verify with Search Console, analytics and real user testing._
