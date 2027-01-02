# LiveSimulators SEO Remediation Backlog (Prioritized P0–P3)

> **Status:** Audit complete. No source code has been modified yet.  
> **Rule:** Every remediation below preserves simulator physics solvers, animations, canvas graphics, and existing UI behavior.

---

## P0 — Critical (Fix First)

### [P0-1] Fix Inline GA4 Scripts Blocked by CSP & Bypassing Consent on 6 Static Pages
- **Affected URLs:**
  - `https://livesimulators.com/about/methodology.html`
  - `https://livesimulators.com/guides/beam-deflection-euler-bernoulli.html`
  - `https://livesimulators.com/guides/four-bar-mechanism-kinematics.html`
  - `https://livesimulators.com/guides/pid-tuning-step-by-step.html`
  - `https://livesimulators.com/guides/rankine-cycle-ts-diagram.html`
  - `https://livesimulators.com/guides/rlc-resonance-explained.html`
- **Affected Files:** The 6 HTML files above in `public/`.
- **Evidence:** `netlify.toml` enforces `script-src 'self' https://www.googletagmanager.com` (no `'unsafe-inline'`). All 6 files contain inline `<script>` GA4 snippets that bypass `public/js/ga-consent-init.js` and are blocked by CSP on live Netlify.
- **Recommended Correction:** Replace inline GA4 `<script>` blocks in all 6 files with `<script src="/js/ga-consent-init.js"></script>` (matching `index.html` and `public/for-professors.html`). Remove `console.log('[Google Analytics 4]...')`.
- **Testing Method:** Open DevTools Console on live `/guides/rlc-resonance-explained.html` and `/about/methodology.html`; confirm zero CSP violations and verify GA4 only loads after cookie consent is accepted.

### [P0-2] Fix Soft-404 HTTP `200` on Unknown URLs
- **Affected URLs:** Any nonexistent path (e.g. `https://livesimulators.com/nonexistent-test-404/`, `https://livesimulators.com/404.html`).
- **Affected Files:** `netlify.toml`, `src/utils/seo.ts:809-815`, `scripts/prerender-routes.mjs:940`.
- **Evidence:** Live `GET https://livesimulators.com/nonexistent-test-404/` returned `HTTP 200` with homepage HTML and `<link rel="canonical" href="https://livesimulators.com/">`.
- **Recommended Correction:**
  1. Ensure `not-found` metadata in `src/utils/seo.ts` includes `<meta name="robots" content="noindex, nofollow">` and omits homepage canonical.
  2. Configure Netlify `404` handling (`[[redirects]] from = "/*" to = "/404.html" status = 404` or Netlify Edge/function) only if verified compatible with valid SPA routes that are pre-rendered in `dist/` (since all 131 valid routes are pre-rendered as physical `index.html` files in `dist/`!).
- **Testing Method:** `curl -I https://livesimulators.com/nonexistent-test-404/` returns `404` (or `noindex` meta if SPA-served) while all 131 valid routes return `200`.

---

## P1 — High

### [P1-1] Unify `/departments/*` vs `/department/*` Canonical, Internal Links, Schema & Sitemap
- **Affected URLs:** All 7 department URLs + `/department/*` aliases + all 52 simulator breadcrumbs.
- **Affected Files:** `src/utils/routes.ts`, `src/utils/seo.ts:631`, `src/utils/seoSchema.ts:211,337`, `src/components/Navbar.tsx:233,394,452`, `HomeDepartmentsHub.tsx:415`, `DisciplineExplorer.tsx:193`, `FinalCTA.tsx:213`, `SimulatorEngineeringSections.tsx:900`, `scripts/prerender-routes.mjs`, `public/sitemap.xml`.
- **Evidence:** Canonical is `/departments/<id>/`, but internal links and BreadcrumbList JSON-LD point to `/department/<id>/`, and `sitemap.xml` includes both singular + plural + `/instrumentation/` alias (14 URLs for 6 real departments).
- **Recommended Correction:** Pick ONE canonical pattern (`/departments/<id>/`), update all internal `href`s, `Navbar`, and `BreadcrumbList` JSON-LD to `/departments/<id>/`, add `301` redirects in `netlify.toml` from `/department/:id/*` -> `/departments/:id/` (and `/departments/instrumentation/` -> `/departments/control/`), and keep ONLY the 6 canonical `/departments/<id>/` URLs in `sitemap.xml`.
- **Testing Method:** Inspect `sitemap.xml` (should drop from 86 to ~78 clean canonical URLs); verify `curl -I https://livesimulators.com/department/mechanical/` returns `301 -> /departments/mechanical/`.

### [P1-2] Shorten Titles >= 70 Characters on 5 Static HTML Pages (+ `for-professors.html`)
- **Affected URLs & Files:**
  - `public/about/methodology.html` (82 chars)
  - `public/guides/beam-deflection-euler-bernoulli.html` (85 chars)
  - `public/guides/four-bar-mechanism-kinematics.html` (83 chars)
  - `public/guides/pid-tuning-step-by-step.html` (77 chars)
  - `public/guides/rankine-cycle-ts-diagram.html` (79 chars)
  - `public/for-professors.html` (71 chars on live)
- **Recommended Correction:** Trim `<title>` (and matching `og:title`) to `<= 65` characters without losing topic clarity (e.g. `Euler-Bernoulli Beam Deflection Guide | LiveSimulators`).
- **Testing Method:** Run `audit-dist.mjs` title check and confirm `badTitle: 0` across all 140 HTML files.

### [P1-3] Fix Double `<h1>` in Pre-Rendered Simulator HTML (`52` pages)
- **Affected URLs:** All 52 `/simulator/<id>/` pages.
- **Affected Files:** `scripts/prerender-routes.mjs`.
- **Evidence:** `audit-dist.mjs` detected `h1s: 2` on all 52 pre-rendered simulator HTML files (one injected `<h1` inside the pre-rendered header/commented template + the simulator heading).
- **Recommended Correction:** Inspect `scripts/prerender-routes.mjs` around simulator HTML injection and ensure exactly **one** clean `<h1>` exists per pre-rendered `/simulator/*/` page.
- **Testing Method:** Re-run `npm run build` and verify `multiH1: 0` across `dist/simulator/*/index.html`.

### [P1-4] Fix Duplicate GA4 `page_view` & Duplicate `simulator_launch` Events
- **Affected Files:** `public/js/ga-consent-init.js`, `src/App.tsx:81-102`.
- **Evidence:** Returning consented users trigger `page_view` once from `gtag('config', 'G-WX8V8HH57V')` and a second time from `App.tsx` `useEffect([route])` on mount. `handleLaunchSimulator` also calls both `trackSimulatorLaunch()` and `gtag('event', 'simulator_launch')`.
- **Recommended Correction:** Set `send_page_view: false` on `G-WX8V8HH57V` in `ga-consent-init.js` (so `App.tsx` is the single source of truth for `page_view`, firing once on mount/consent + on route changes), and remove the duplicate `gtag('event', 'simulator_launch')` in `src/App.tsx:100-102`. Also pass `window.location.href` as `page_location` when appropriate.
- **Testing Method:** Verify in GA4 DebugView (requires GA4 property access) that each page load emits exactly 1 `page_view` and each simulator launch emits 1 `simulator_launch`.

---

## P2 — Medium

### [P2-1] Add `noindex, follow` to `/embed/*` Routes
- **Affected URLs:** All 52 `/embed/<id>/` pages.
- **Affected Files:** `src/utils/seo.ts:700-715`, `scripts/prerender-routes.mjs`.
- **Impact:** Prevents LMS iframe views from being indexed alongside canonical `/simulator/<id>/` pages.

### [P2-2] Cross-Link Static Engineering Guides (`/guides/*.html`) from Simulator Pages
- **Affected Files:** `src/components/DedicatedSimulatorPage.tsx` (or `EngineeringTheoryFormulas.tsx`) for the 5 matching simulators (`rlc-resonance`, `pid-tuning`, `beam-bending`, `rankine-cycle`, `four-bar-mechanism`).
- **Impact:** Passes internal link authority to deep-dive guides and improves AI/search topic clustering.

### [P2-3] Improve `formatSeoTitle` Truncation Word-Budget
- **Affected Files:** `src/utils/seo.ts:32-45`.
- **Evidence:** `maxLen = 60` cuts a few simulator titles mid-phrase (`Planar 4-Bar Grashof Kinematics & Coupler | LiveSimulators`). Raising `maxLen` to `65` (still safely under Bing's `70`-char limit) allows cleaner full phrases.

---

## P3 — Enhancements & External Account Checks

### [P3-1] Submit Updated Sitemap & Run IndexNow Post-Deploy (Requires External Account / Live Deploy)
- Confirm `https://livesimulators.com/sitemap.xml` is submitted in **Google Search Console** and **Bing Webmaster Tools** (`Sitemaps`).
- Run `node scripts/submit-indexnow.mjs` after deploying changes to notify Bing/IndexNow immediately.

### [P3-2] Verify GA4 Enhanced Measurement Settings (Requires GA4 Account Access)
- In GA4 Admin (`G-WX8V8HH57V`) → **Data Streams** → **Enhanced Measurement**, verify whether **"Page changes based on browser history events"** is toggled ON or OFF so it does not double-count `App.tsx` `page_view` events.

### [P3-3] Build High-Quality Academic & Engineering Backlinks
- Addresses Bing Webmaster Tools Moderate notice (*"Your site lacks inbound links from high-quality domains"*): share `/for-professors.html` and `/embed/*` snippets with university engineering faculty, IEEE/ASME educational directories, and open-courseware lists.
