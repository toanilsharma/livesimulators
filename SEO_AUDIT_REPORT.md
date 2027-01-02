# Complete Technical, Content & AI-Readiness SEO Audit Report — LiveSimulators (`https://livesimulators.com`)

**Audit Date:** 2027-01-02 (Audited against local workspace `e:\GOOGLE AI STUDIO\LIVESIMULATORS\ACTUAL`, local production build `dist/`, and live production endpoints at `https://livesimulators.com`)  
**Mode:** Read-only Audit & Report (Zero source code, routing, or deployment modifications made).  
**Companion Deliverables:**
- `SEO_PAGE_INVENTORY.csv` (All 140 pre-rendered & static HTML pages with canonical, title, description, H1, OG, JSON-LD, GA4, and issue status)
- `SEO_REMEDIATION_BACKLOG.md` (Prioritized P0–P3 remediation backlog with exact file targets, fixes, and verification methods)

---

## 1. Executive Summary & Architecture Overview

### Technology Stack & Rendering Pipeline
- **Frontend:** React 19 (`react` ^19.0.1), Vite 6 (`vite` ^6.2.3), TypeScript (~5.8.2), Tailwind CSS v4 (`@tailwindcss/vite`), KaTeX (`katex` ^0.18.7), Lucide Icons.
- **Routing:** Custom History API router in `src/utils/routes.ts` (`parsePathToRoute`, `routeToPath`, `navigateTo`) + `src/App.tsx`.
- **Static Pre-Rendering & Discovery:**
  - `scripts/prerender-routes.mjs` generates **131** route-specific `index.html` files in `dist/` (covering `/`, 7 informational pages, 14 department routes/aliases, 52 simulator pages, 52 `/embed/*` views, 5 `/lab/*` pages, plus `404.html`).
  - `public/` contributes **9** additional static HTML pages (`public/for-professors.html`, `public/contact-form.html`, `public/about/methodology.html`, 5 `public/guides/*.html`, plus `dist/index.html` = **140** HTML files total).
  - `scripts/generate-llms-txt.mjs` generates `public/llms.txt` (`63.3 KB`) and `public/llms-full.txt` (`553.3 KB`).
- **Hosting & Security Headers:** Netlify (`netlify.toml`) with strict HTTPS HSTS (`max-age=31536000; includeSubDomains; preload`), enforced CSP Stage B (`script-src 'self' https://www.googletagmanager.com`), explicit static pass-through rules for `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, and an SPA fallback `/* -> /index.html (200)`.

### Overall Verdict
LiveSimulators has a **strong foundation** (131 pre-rendered semantic HTML routes, JSON-LD schemas, KaTeX math, rich worked engineering content, explicit AI crawler rules in `robots.txt`, `llms.txt` / `llms-full.txt`, and clean `< 500 kB` Vite chunks). However, the audit identified **critical and high-priority technical, canonical, SPA-404, CSP, and GA4 issues** that directly affect indexing cleanliness, duplicate URL signals, and analytics accuracy.

---

## 2. Technical SEO Findings

### 2.1 Crawlability, HTTP Status Codes & Soft-404s
- **[P0 — Critical] Unknown URLs return HTTP `200` (Soft-404) with Homepage Canonical:**
  - **Evidence (Live Probe):** `GET https://livesimulators.com/nonexistent-test-404/` returned **`HTTP 200`** with `index.html` (`<title>LiveSimulators - Interactive Engineering Simulations</title>` and `<link rel="canonical" href="https://livesimulators.com/">`).
  - **Cause:** `netlify.toml` line 25 (`from = "/*"`, `to = "/index.html"`, `status = 200`) intercepts nonexistent paths at the CDN layer before React mounts `NotFoundPage`. Furthermore, `dist/404.html` itself has `<link rel="canonical" href="https://livesimulators.com/">` (`src/utils/seo.ts:813` sets `canonicalUrl` to `/404/`, yet live `https://livesimulators.com/404.html` returned `200` with `canon: https://livesimulators.com/`).
  - **Impact:** Search engines treat unknown/typoed URLs as Soft-404s or homepage duplicates, wasting crawl budget.
- **Verified Working:**
  - `https://www.livesimulators.com/` -> `301` -> `https://livesimulators.com/`
  - `http://livesimulators.com/` -> `301` -> `https://livesimulators.com/`
  - `robots.txt`, `sitemap.xml`, `llms.txt`, and `e4f8c2a19d7b40328a6c5e1f9b3d7a24.txt` all return `HTTP 200` with proper `Content-Type`.

### 2.2 Canonical URLs, Internal Linking & `sitemap.xml` Conflicts
- **[P1 — High] `/department/*` (singular) vs `/departments/*` (plural) Split Signals:**
  - **Evidence:**
    - `src/utils/routes.ts:169` (`routeToPath`) and `<link rel="canonical">` output **plural** `/departments/:id/` (e.g. `https://livesimulators.com/departments/mechanical/`).
    - **However**, internal navigation links in `src/components/Navbar.tsx` (`233, 394, 452`), `HomeDepartmentsHub.tsx` (`415`), `DisciplineExplorer.tsx` (`193`), `FinalCTA.tsx` (`213`), `SimulatorEngineeringSections.tsx` (`900`), **AND BreadcrumbList JSON-LD** (`src/utils/seo.ts:631`, `src/utils/seoSchema.ts:211, 337`) all point to **singular** `/department/:id/`!
    - Meanwhile, `public/sitemap.xml` (`86` URLs) submits **both** `/departments/*/` (7 URLs) **and** `/department/*/` (7 URLs), plus the alias `/departments/instrumentation/` & `/department/instrumentation/` (which canonicalize to `/departments/control/`).
  - **Impact:** Google and Bing receive conflicting signals (sitemap + internal links + Breadcrumb schema point to non-canonical `/department/*/` while `<link rel="canonical">` points to `/departments/*/`).
- **[P2 — Medium] `/embed/*` Pages Are Indexable (`index, follow`) Despite Canonicalizing to `/simulator/*/`:**
  - **Evidence:** All 52 `/embed/<id>/` pre-rendered HTML files inherit `index, follow` from `index.html`.
  - **Impact:** If an LMS/external site links directly to `/embed/<id>/`, crawlers may waste crawl budget on stripped embed frames. Adding `noindex, follow` on `/embed/*` routes keeps them out of search results cleanly while preserving link equity.

### 2.3 Page Titles, Meta Descriptions & Heading Structure (`H1`–`H3`)
- **[P1 — High] 5 Static HTML Pages Still Have Titles >= 70 Characters (and Live `for-professors.html` = 71 chars):**
  - **Evidence (`dist/` audit):**
    1. `public/about/methodology.html` — **82 chars** (`Numerical Methodology, Physics Verification & Standards Reference | LiveSimulators`)
    2. `public/guides/beam-deflection-euler-bernoulli.html` — **85 chars**
    3. `public/guides/four-bar-mechanism-kinematics.html` — **83 chars**
    4. `public/guides/pid-tuning-step-by-step.html` — **77 chars**
    5. `public/guides/rankine-cycle-ts-diagram.html` — **79 chars**
  - *(Note: Dynamic React/pre-rendered simulator & department titles in `src/utils/seo.ts` are now all `< 70` chars locally via `formatSeoTitle`, though live `https://livesimulators.com/simulator/four-bar-mechanism/` showed `62` chars and `for-professors.html` showed `71` chars.)*
- **[P1 — High] Pre-Rendered `/simulator/*/` HTML Contains `2` `<h1>` Tags (`multiH1: 52`):**
  - **Evidence (`dist/` audit):** All 52 `/simulator/*/index.html` files generated by `scripts/prerender-routes.mjs` contain `2` `<h1>` elements (one from the pre-rendered header/commented/injected template + the simulator `<h1>`), whereas `DedicatedSimulatorPage.tsx` renders 1 `<h1>` at runtime.
  - **Evidence (`public/contact-form.html`):** Has `0` `<h1>` tags and no `og:image`, though it is marked `noindex, nofollow` (used for Netlify Forms detection).
- **Verified Passing:**
  - `0` pages missing meta descriptions (`noDesc: 0`).
  - `0` `<img>` tags missing `alt` attributes (`missingAlt: 0`).
  - Structured Data (`Organization`, `WebSite`, `BreadcrumbList`, `SoftwareApplication`, `LearningResource`, `FAQPage`, `TechArticle`) is present across pre-rendered routes.

---

## 3. Content SEO & AI Search Readiness (Google, Bing, OpenAI, Perplexity)

### Content Quality
- **Strong Technical Depth:** Each of the 52 simulators includes real governing equations (KaTeX), worked analytical calculations (`workedCalculations.ts`), failure/fault-injection presets (`faultInjection.ts`), guided lab experiments (`simulatorExperiments.ts`), and cross-discipline equivalents (`crossDisciplineEquivalents.ts`).
- **[P2 — Medium] Static Guides (`public/guides/*.html`) Are Not Linked Prominently from Main Navigation / Simulator Pages:**
  - The 5 static engineering guides (`rlc-resonance-explained.html`, `pid-tuning-step-by-step.html`, `beam-deflection-euler-bernoulli.html`, `rankine-cycle-ts-diagram.html`, `four-bar-mechanism-kinematics.html`) are in `sitemap.xml`, but lack contextual links from the matching simulator pages (`DedicatedSimulatorPage.tsx`) and homepage hub.
- **[P2 — Medium] Duplicate Department Meta Descriptions & Truncated Simulator Titles:**
  - All `/department/*/` and `/departments/*/` pairs share identical descriptions (`2x`–`4x`), and `formatSeoTitle` at `maxLen = 60` mid-word/phrase-clips some long simulator titles (e.g., `Planar 4-Bar Grashof Kinematics & Coupler | LiveSimulators`).

### Google, Bing, OpenAI & Perplexity Readiness
- **`robots.txt`:** Explicitly allows `Googlebot`, `Bingbot`, `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `PerplexityBot`, `Applebot-Extended`, `Amazonbot`, and declares `Sitemap: https://livesimulators.com/sitemap.xml`.
- **`llms.txt` & `llms-full.txt`:** Accessible at `HTTP 200` with `CORS *` and `text/plain; charset=utf-8`.
- **IndexNow (`e4f8c2a19d7b40328a6c5e1f9b3d7a24.txt`):** Present and returning `HTTP 200` on live production.
- **Note on External Accounts:** Live crawl errors, indexed page counts, and sitemap processing status inside **Google Search Console** and **Bing Webmaster Tools** cannot be inspected without direct account login access.

---

## 4. Google Tag / GA4 Implementation Audit

- **Measurement IDs Found in Repo:**
  - Primary GA4 Measurement ID: **`G-WX8V8HH57V`**
  - Linked Google Tag ID: **`GT-MKRVD4QN`**
  - Cross-domain linker domains: `['livesimulators.com', 'mech.livesimulators.com', 'designcalculators.co.in']`
- **SPA Coverage (`public/js/ga-consent-init.js` + `src/App.tsx`):**
  - Consent-first bootloader (`ga-consent-init.js`) correctly blocks loading `gtag.js` until `livesim_cookie_consent === 'accepted'`.
  - `src/App.tsx:81-94` listens to `[route]` and dispatches `gtag('event', 'page_view', { page_title, page_location: meta.canonicalUrl, page_path: path })`.
- **Verified GA4 Bugs:**
  1. **[P0 — Critical] 6 Static HTML Pages Bypass Consent & Break Under Enforced CSP:**
     - `public/about/methodology.html` and all 5 `public/guides/*.html` pages hardcode inline `<script>` tags loading `https://www.googletagmanager.com/gtag/js?id=G-WX8V8HH57V` directly without `ga-consent-init.js`.
     - Because `netlify.toml` enforces `script-src 'self' https://www.googletagmanager.com` **without `'unsafe-inline'`**, the inline `gtag('config', ...)` `<script>` blocks on those 6 pages are **blocked by browser CSP** (so GA4 config/events never execute on those pages, while the external `gtag/js` script still loads without consent!).
     - Additionally, `GT-MKRVD4QN` on those 6 pages is missing `send_page_view: false`.
  2. **[P1 — High] Duplicate Initial `page_view` & Duplicate `simulator_launch` Events:**
     - When a returning visitor already has `livesim_cookie_consent=accepted`, `ga-consent-init.js` calls `gtag('config', 'G-WX8V8HH57V', ...)` (which fires `page_view` #1), and `src/App.tsx:84` immediately fires `gtag('event', 'page_view', ...)` (#2) on initial mount.
     - `src/App.tsx:97-102` (`handleLaunchSimulator`) calls **both** `trackSimulatorLaunch(simulator.title)` (`src/utils/analytics.ts`) **and** `(window as any).gtag('event', 'simulator_launch', ...)` — sending **2 identical `simulator_launch` events** per click.
- **Requires External GA4 Account Access:** Confirming real-time hit ingestion, Enhanced Measurement settings (`History change` toggle — if enabled in GA4 Admin, it can create a 3rd `page_view` on `pushState`!), and Search Console product linking requires access to the GA4 property (`G-WX8V8HH57V`).

---

## 5. Performance & Functionality Assessment

- **Bundle Sizes (Verified):** All production JS chunks are `< 500 kB` (`index` `444.96 kB` / `122.18 kB` gzip; `DedicatedSimulatorPage` `290.44 kB`; `sim-catalog` `279.98 kB`; `sim-experiments` `138.76 kB`; `sim-engineering` `114.40 kB`; `sim-renderers` `200.24 kB`).
- **Assets Caching:** `/assets/*` has `public, max-age=31536000, immutable`; HTML has `public, max-age=0, must-revalidate`.
- **Safe Performance Observation:** No simulator math or Web Worker bottlenecks affect SEO. The only non-intrusive CWV improvement is self-hosting or keeping `display=swap` on Google Fonts and ensuring `preconnect` stays in `<head>` (already present).
