# Standards, Trademark & Institutional Affiliation Audit — LiveSimulators

**Scope:** Entire LiveSimulators repository (`src/`, `public/`, `scripts/`, `index.html`) and live site (`https://livesimulators.com`).  
**Mode:** Read-only Audit & Report (Zero source code modified).  
**Objective:** Ensure LiveSimulators is positioned strictly as an independent educational simulation platform, retaining legitimate technical standard references under nominative fair use while eliminating wording that could imply official approval, certification, accreditation, endorsement, sponsorship, partnership, or legal code conformity.

---

## 1. Executive Summary & Existing Safeguards

LiveSimulators already includes strong non-affiliation and nominative fair-use disclaimers in several core locations:
- `src/components/pages/DisclaimerPage.tsx:129-132` — Explicit independence & trademark ownership statement.
- `src/components/pages/TermsPage.tsx:117` — Third-Party Trademarks & Non-Affiliation clause.
- `src/components/Footer.tsx:630` — Site-wide Non-Affiliation & Standards Reference Notice.
- `src/components/department/DepartmentStandardsMatrix.tsx:314` — Standards Citation & Nominative Fair Use Notice.
- `src/components/DepartmentPage.tsx:468` & `src/components/DedicatedLabPage.tsx:222` — Standards Citation & Non-Affiliation / Engineering Reference Context notices.
- `public/about/methodology.html:346,364` — Standards Reference vs Certification Disclosure.
- `public/for-professors.html:377` — Fair Use Notice for Canvas, Moodle, and Blackboard trademarks.

**However**, the audit uncovered **multiple High- and Medium-risk statements** in pre-rendered HTML, LLM discovery files, comparison tables, UI badges, and ABET/standards copy that assert code **conformity**, **compliance**, **calibration**, **verification against** standards, or **accreditation compliance** — which contradict the disclaimers and create avoidable legal/trademark risk.

---

## 2. Authoritative Standards & Trademarks Inventory

All technical standard numbers cited in the codebase were cross-checked against official scope definitions:

| Standards Body | Mentions | Representative Cited Designations | Technical Accuracy Status |
|---|---:|---|---|
| **IEC** | 345 | `IEC 60076` (Power Transformers), `IEC 60381-1` (4–20 mA DC signals), `IEC 60534` (Control Valves), `IEC 61131-3` (PLC Languages), `IEC 61515` / `IEC 62040-3` | Legitimate technical scopes. Keep designations; replace "COMPLIANT" / "Standards Compliance" framing. |
| **IEEE** | 297 | `IEEE Std 1459-2010` (Power Quantities), `IEEE 1547`, `IEEE 141` | Legitimate technical scopes. Keep designations; replace "conforming to" / "COMPLIANT". |
| **ISO** | 160 | `ISO 5167` / `ISO 5167-2` (Orifice/DP Flow Measurement) | Legitimate technical scope. Keep designation; replace "Fully compliant with ISO 5167-2" with "Models ISO 5167-2 geometry & equations". |
| **ASME** | 148 | `ASME B31.3` (Process Piping), ASME Steam Tables | Legitimate technical scope. |
| **AISC** | 110 | `AISC 360-16` / `AISC 360` (Structural Steel Buildings) | Legitimate technical scope. |
| **ISA** | 99 | `ISA-75` (Control Valves), `ISA S51.1` (Process Instrumentation Terminology) | Legitimate technical scope. |
| **API** | 83 | `API 610` (Centrifugal Pumps), `API 617` | Legitimate technical scope. |
| **ASTM / ACI / ASCE** | 136 | `ASCE 7-22`, `ACI 318`, `ASTM` geotechnical/material methods | Legitimate technical scopes. |
| **NAMUR** | 46 | `NAMUR NE 43` (4–20 mA failure signal levels: <3.6 mA / >21.0 mA) | Legitimate technical scope. |
| **ABET** | 25 | `ABET EAC Outcomes 1 & 6`, `ABET Accreditation Curriculum` | **Attention:** ABET accredits university degree *programs*, never software tools. Avoid "ABET-Compliant" or "ABET accreditation course compliance". |
| **NIST / ANSI / ASHRAE / NFPA / NEMA / OSHA** | 76 | `NFPA`, `NEMA`, `NIST`, `ANSI`, `ASHRAE`, `OSHA` | Legitimate technical references; avoid "Calibrated" or "OSHA & EHS Compliance" as a product certification claim. |
| **Third-Party Trademarks** | 75+ | `PhET`, `Falstad`, `MATLAB`, `Simulink`, `Canvas`, `Moodle`, `Blackboard` | Nominative comparison/compatibility references; keep trademark notices intact. |

*(Note: `"compliance voltage"` in 4–20 mA current loop simulators and `"Compliance Margin"` in `DedicatedSimulatorPage.tsx:1145` / `math.worker.js:575` are legitimate electrical engineering terms meaning maximum loop supply voltage headroom, NOT regulatory compliance — retain as-is.)*

---

## 3. Risk-Ranked Findings & Recommended Replacements

### HIGH RISK (Implies Official Conformity, Compliance, Accreditation, or Certification)

| # | Exact Location | Exact Evidence | Risk Reason | Recommended Replacement Wording |
|---|---|---|---|---|
| **H-1** | `scripts/prerender-routes.mjs:525` | `Mathematical boundaries, physical tolerance thresholds, and sizing criteria across ${escapeHtml(dept.name)} conform to published industry codes:` | Directly claims LiveSimulators models **"conform to published industry codes"**. | `Mathematical formulations, physical operating bounds, and sizing examples across ${escapeHtml(dept.name)} reference published engineering literature and standards:` |
| **H-2** | `scripts/generate-llms-txt.mjs:34` | `...conforming to ${s.standardReference || 'IEEE/IEC standards'}.` | Tells AI crawlers (ChatGPT, Perplexity, Google) that outputs conform to IEEE/IEC standards. | `...referencing equations and concepts from ${s.standardReference || 'published IEEE/IEC literature'}.` |
| **H-3** | `src/components/pages/ComparisonPage.tsx:95,101,105,306` & `scripts/prerender-routes.mjs:737,762-764` | `International Standards Compliance`, `Every model is mathematically bounded and calibrated against IEEE, IEC, API, ASME, ISA, ISO, AISC, and ACI published consensus standards.`, `Full Consensus Standards: Sized and calibrated against IEEE 1459...` | Presents LiveSimulators as having "Full Consensus Standards" compliance and official calibration. | `Engineering Standards Context`, `Models illustrate classical equations and boundary checks referenced in IEEE, IEC, API, ASME, ISA, ISO, AISC, and ACI literature (for educational use only).`, `Standards-Referenced Models: Illustrates equations from IEEE 1459, IEC 60076...` |
| **H-4** | `src/components/department/DepartmentKnowledgeBlock.tsx:92` | `note={ABET-Compliant Browser Solvers via 4th-Order Runge-Kutta Integration}` | ABET does not certify or deem software "ABET-Compliant". | `note={Educational Browser Solvers via 4th-Order Runge-Kutta Integration}` |
| **H-5** | `src/components/department/DepartmentLabWorksheetModal.tsx:37,236` & `public/for-professors.html:73-101,136` | `Accreditation Alignment: ABET Student Outcome 1...`, `Accreditation: ABET EAC Outcomes 1 & 6`, `"educationalFramework": "ABET Accreditation Curriculum"`, `for ABET accreditation course compliance?` | Implies official ABET accreditation alignment or compliance. | `Curriculum Mapping: Supports coursework aligned with Outcomes 1 & 6`, `Curriculum Mapping: Outcomes 1 & 6 Concepts`, `"educationalFramework": "Undergraduate Engineering Curriculum"`, `for undergraduate engineering coursework?` |
| **H-6** | `src/utils/simulatorExplanations.ts:460,530` | `badgeLabel: 'AISC 360 COMPLIANT'`, `...in verified compliance with **${sim.standardReference || ...}**` | Claims "AISC 360 COMPLIANT" and "verified compliance" in live UI badges and explanations. | `badgeLabel: 'WITHIN AISC 360 LIMIT'`, `...referencing analytical formulations from **${sim.standardReference || ...}**` |
| **H-7** | `src/utils/engineeringScenarios.ts:162,209,273` | `'Fully compliant with ISO 5167-2...'`, `'...conforming to IEEE Std 1459-2010.'`, `Compliant with ${sim.standardReference...}` | Directly states scenarios are "Fully compliant with ISO 5167-2" and "conforming to IEEE Std 1459-2010". | `'Within ISO 5167-2 geometric & Reynolds range...'`, `'...unity displacement power factor (cos φ = 1.0) as defined in IEEE Std 1459-2010 literature.'`, `Nominal operating regime (referencing ${sim.standardReference || 'standard engineering criteria'}).` |
| **H-8** | `public/guides/pid-tuning-step-by-step.html:435` & `public/guides/rlc-resonance-explained.html:435` | `ISA S51.1 &amp; IEC 61131-3 COMPLIANT`, `IEEE 1459 COMPLIANT` | Prominent uppercase banner claiming official standard compliance. | `ISA S51.1 &amp; IEC 61131-3 REFERENCE`, `IEEE 1459 POWER DEFINITIONS` |

---

### MEDIUM RISK (Implies Calibration, Official Verification, or Compliance Framing)

| # | Exact Location | Exact Evidence | Risk Reason | Recommended Replacement Wording |
|---|---|---|---|---|
| **M-1** | `src/components/CivilLab.tsx:364` | `Real-time computational engines calibrated to AISC 360-16, AASHTO LRFD, ASCE 7-22, and ASTM geotechnical testing standards.` | "Calibrated to" can imply official certification or engineering sign-off. | `Real-time educational solvers referencing equations from AISC 360-16, AASHTO LRFD, ASCE 7-22, and ASTM textbooks.` |
| **M-2** | `src/components/Navbar.tsx:608` & `src/App.tsx:225` | `<span>Standards-Calibrated Suites</span>`, `{/* ... (IEEE / IEC / NFPA Calibrated) */}` | Uses "Standards-Calibrated" as a product label in primary navigation. | `<span>Industrial Reference Suites</span>` |
| **M-3** | `scripts/generate-llms-txt.mjs:107,263,384` | `standards compliance matrix`, `Industrial Standards Compliance`, `All models validated against closed-form analytical solutions and published benchmarks (NIST, IEEE, ASME, API).` | "Standards Compliance" in `llms.txt` / `llms-full.txt` propagates compliance claims to AI search engines. | `standards reference matrix`, `Referenced Standards Context`, `Models verified against closed-form analytical textbook solutions and published reference problems.` |
| **M-4** | `src/utils/seo.ts:183,202` | `...IEC/IEEE standards compliance...` | Uses "standards compliance" in public `<meta name="description">`. | `...IEC/IEEE standards reference models...` |
| **M-5** | `src/utils/workedCalculations.ts:140,235` | `let regimeTitle = 'NAMUR NE 43 Compliant Operating Range (4.0 - 20.0 mA)';`, `let regimeTitle = 'AISC 360 Compliant Flexure (δ ≤ L/360)';` | Labels calculated student outputs as "Compliant". | `'NAMUR NE 43 Normal Signal Range (4.0 - 20.0 mA)'`, `'Serviceability Check: Deflection δ ≤ L/360 (AISC 360 reference)'` |
| **M-6** | `src/components/InstrumentationLab.tsx:191` | `code: 'IEC 60381-1 VALID (4.0 - 20.0 mA)'` | "VALID" beside standard number reads like certification. | `code: 'IEC 60381-1 RANGE (4.0 - 20.0 mA)'` |
| **M-7** | `src/config/labs.ts:161` | `sectors: ['High-Voltage Operations', 'Mine Sites & Heavy EPC', 'OSHA & EHS Compliance', 'Industrial Plants']` | Lists "OSHA & EHS Compliance" as a lab sector tag. | `'Industrial Electrical Safety Training'` |

---

### LOW RISK (Minor Internal / UI Wording Cleanup)

| # | Exact Location | Exact Evidence | Risk Reason | Recommended Replacement Wording |
|---|---|---|---|---|
| **L-1** | `src/components/DedicatedSimulatorPage.tsx:993` & `public/math.worker.js:396` | `description: 'Inter-story drift safety compliance'` | Minor internal metric tooltip wording. | `description: 'Inter-story drift ratio check (<2% reference limit)'` |
| **L-2** | `src/components/pages/ContactPage.tsx:271` & `scripts/prerender.ts:710` | `Official Email` | "Official" is unnecessary; "Contact Email" or "Direct Email" is cleaner. | `Direct Email` |
| **L-3** | `src/utils/engineeringTheory.ts:439` | ``value: `Verified against ${sim.badge} analytical benchmark` `` | "Verified against" standard badge can sound like third-party verification. | ``value: `Analytical benchmark (${sim.badge} reference)` `` |

---

## 4. Conclusion
- **Keep** all legitimate engineering standard designations (`IEEE Std 1459-2010`, `IEC 60381-1`, `NAMUR NE 43`, `ISO 5167-2`, `AISC 360-16`, `ASCE 7-22`, `IEC 60076`, `IEC 60534`, `ISA-75`, `API 610`, `ASME B31.3`) — they are essential for engineering accuracy and technical SEO.
- **Replace** all "conform to", "compliant", "calibrated to", and "ABET accreditation compliance" phrasing listed in Section 3 with neutral, accurate educational phrasing (*"references"*, *"models"*, *"within range"*, *"for educational exploration"*).
- **No code was modified** during this audit.
