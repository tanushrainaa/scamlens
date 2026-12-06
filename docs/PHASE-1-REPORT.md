# ScamLens Phase 1 engineering report

## A. Executive summary

Phase 1 corrects category math, confines URL and contextual signals to their evidence, routes saving and exports through one redaction policy, validates stored assessments, and makes the Analyze and History pages distinguish current input from a saved result. The app remains static and local-first. The review includes dependency upgrades, static-hosting header configuration, and a CI workflow.

## B. Repository baseline

- Starting branch `phase-1/development`, clean at `93ebcfd1d3153e1f48c7d88046f217823f4a18c4`, the verified recovery commit.
- Codex Cloud, Node.js 24.22.3, npm 11.19.1.
- The baseline commands in this session passed with 298 tests across 9 files, 95/95 High-threshold classifications, typecheck, lint and build. The earlier normal worker run passed 297/298, with the existing oversized-input guard measuring 206.26 ms against its 200 ms limit. The prior single-worker rerun passed 298/298.
- Baseline audit returned 32 affected package entries, including 14 critical, four high and 14 moderate. These totals include dependency chains and are not counts of distinct vulnerabilities.

## C. Verified defects and corrections

| Severity | Finding and root cause | Correction and regression coverage |
| --- | --- | --- |
| Critical | The category accumulator in `scoring.ts` multiplied intermediate values by 100, then treated those values as fractions on subsequent accumulation. | Keep fractional inputs through Noisy-OR, round once, retain strongest weight per ID, skip non-finite terms and bound reductions. Exact 51/100 for two 0.3 terms, duplicate boost/rule handling, empty categories and deterministic runs are tested in `phase1.test.ts`. |
| High | The URL trust branch zeroed structural risk and suppressed independent link findings in `analyzeUrl.ts`, `analyze.ts` and `mitigations.ts`. The suffix heuristic also misidentified some ownership boundaries. | Use WHATWG for parsed host and path, public-suffix rules for registrable domains, and independent structural results. Test recognized and suspicious mixed URLs, malformed/disallowed destinations, private suffixes, obfuscated offsets and shortener limitations. |
| High | The old mitigation window spanned from the first to last match and could downgrade a request anywhere in that area. Case handling differed by stage and exclusions also reduced the remaining score. | Check all deduplicated matches before display truncation, use case-insensitive local clause checks and recognize bounded informational OTP announcements followed by a warning. Exclusion removes the rule term once. Regression cases cover uppercase warnings, credential lists and mixed requests. |
| High | History masked only the top-level text. Clipboard and JSON fallback serialized raw analysis, and PNG captured the live result DOM. | Serialize a typed redacted report and derive nested match text from redacted source slices. Omit URL suffixes from stored URL fields and capture PNG from an isolated redacted summary. Tests inspect saved JSON, clipboard JSON, the PNG source and fallback JSON. |
| High | Stored records were loosely cast, partial failures could appear successful, repeated saves grew duplicate rows, and History re-ran analysis on redacted text. | Validate nested schemas and ranges, keep unreadable originals, sanitize readable legacy data, deduplicate IDs, display write failures, and reopen the original engine version and saved result via its ID. Storage and page tests cover these paths. |
| High | An edited textarea could display and export the previous result. Input slicing hid discarded text. | Invalidate results and export controls on edits, guard delayed fallback/download completion, announce partial input and carry the flag into saved reports. Tests exercise stale controls and cap notices. |
| High | Long letters triggered repeated backtracking in the leet detector and the engine scanned for URLs twice. Mapping the compressed layer used indices from the intermediate layer. | Remove repeated scanning within an ASCII letter run, use one extracted URL list, skip equal leet layers, cap displayed evidence and map UTF-16 character ends through each transformation. Preserve the 200 ms tests. New Unicode/offset checks cover supplementary forms and repeat compression. |
| High | Several runtime and development dependencies had registry advisories. | Upgrade Vite, Vitest and React Router to patched ranges, remove the unused PWA dependency, and constrain compatible transitive fixes. Retain loopback and explicit Vite host settings and add static-hosting security headers. See F and H. |

### Preservation review

The branch review found four additional edge cases. In-memory fallback could revive reports when site storage was cleared. Storage errors for an exhausted quota could also be misclassified when the probe failed. The store now distinguishes its session-only fallback from saved reports and reports quota errors directly. Both paths have regression tests. PNG capture now positions an outer staging element offscreen and captures its normally positioned child. The export test verifies the layout boundary as well as the masked text. The insufficient-input path now preserves the truncation flag, with a regression test for a blank retained prefix.

## D. File inventory

| Status | Files and purpose |
| --- | --- |
| Modified | `package.json`, `package-lock.json` — dependencies, lockfile and verbose dataset output. |
| Modified | `src/engine/analyze.ts`, `src/engine/mitigations.ts`, `src/engine/normalize.ts`, `src/engine/scoring.ts`, `src/engine/types.ts` — scoring, context, offsets, version and partial-input metadata. |
| Modified | `src/engine/url/analyzeUrl.ts`, `src/engine/url/brands.ts`, `src/engine/url/parseUrls.ts` — URL parsing, domain boundaries, independent evidence and removal of the old suffix list. |
| Modified | `src/storage/historyStore.ts`, `src/storage/mask.ts` — history compatibility, validation routing, safe persistence and identifier masking. |
| Modified | `src/pages/AboutPage.tsx`, `src/pages/AnalyzePage.tsx`, `src/pages/HistoryPage.tsx` — wording, current input, saved assessment and persistence statuses. |
| Modified | `src/components/analyze/InputPanel.tsx`, `src/components/results/CategoryBar.tsx`, `src/components/results/ResultsPanel.tsx`, `src/components/results/SaveButtons.tsx`, `src/components/results/ShowTheMath.tsx`, `src/components/results/UrlTable.tsx` — input accessibility, charts, safe exports and scoring descriptions. |
| Modified | `tests/analyze.page.test.tsx`, `tests/history.page.test.tsx`, `tests/results.test.tsx`, `tests/storage.test.ts`, `tests/url.test.ts` — regression coverage and expected OTP/PSL semantics. |
| Added | `src/storage/report.ts`, `src/storage/reportSchema.ts`, `tests/phase1.test.ts` — typed redaction, runtime validation and cross-cutting regressions. |
| Added | `.github/workflows/quality.yml`, `public/_headers` — Cloud-independent quality checks and optional static-hosting headers. |
| Added | `README.md`, `PRIVACY.md`, `SECURITY.md`, `docs/PHASE-1-REPORT.md` — project usage, privacy, reporting and engineering evidence. |
| Removed | No repository files. The unused PWA package and its transitive dependencies were removed from the manifest and lockfile. |

## E. Testing and evaluation

- Final lockfile installation passed with `npm ci`. Type checking, lint and production build passed.
- Both normal and single-worker runs passed **316 tests across 10 files**, up from 298 across nine. The existing timing limits and dataset gates stayed in place.
- The dataset command passed all five checks. Both baseline and final scored **95/95** at the High threshold. Accuracy, precision, recall and F1 were each **100%** with 55 true positives, 40 true negatives, zero false positives and zero false negatives.
- At the Medium threshold, baseline and final both measured **97.9% accuracy, 96.5% precision, 100% recall and 98.2% F1**. Both had 55 true positives, 38 true negatives, two false positives and zero false negatives. Interim work initially raised five legitimate items to Medium, prompting scoped announcement/list handling. The bundled dataset and labels were unchanged.
- Cloud Chromium rendered the Analyze page and executed the bundled OTP sample. The score, verdict and text highlights displayed. Component tests verify save, reopen, delete, failures and export routing. PNG pixel-level masking and responsive browser sweeps were not verified manually.
- CI is defined locally. GitHub-hosted execution is unverified because this phase remains in Codex Cloud. No deployment ran.

## F. Security and privacy assessment

User content is kept in memory for analysis, rendered as text, and never used to navigate or fetch. Site recognition and suffix membership provide structural context only. Saving is manual. Redacted copy, history, PNG and fallback paths share one transformation. Clipboard and download files are controlled by the browser after export. Valid legacy entries can be migrated. Unsupported, malformed or duplicate stored data is preserved when safe rewriting is unavailable. The UI reports storage failures.

Redaction is length-preserving for input and matched text, and discards URL suffixes from the persisted URL representation. Pattern-based masking misses some private values, especially unfamiliar formats or unlabeled secrets. Local history is not encrypted. Hosts, versions and heuristic findings remain visible in exports.

A fresh npm registry audit for preservation reported zero production findings and 11 moderate development package entries. The entries represent two paths through the lint dependency tree and three underlying advisories. The browser build does not include these lint packages. Audit results apply to the registry snapshot.

| Moderate entry | Reported dependency path |
| --- | --- |
| `@typescript-eslint/eslint-plugin` | Its parser, type utilities and ESLint |
| `@typescript-eslint/parser` | TypeScript ESTree and ESLint |
| `@typescript-eslint/type-utils` | TypeScript ESTree, shared utilities and ESLint |
| `@typescript-eslint/typescript-estree` | `minimatch` |
| `@typescript-eslint/utils` | TypeScript ESTree and ESLint |
| `eslint` | `file-entry-cache` |
| `file-entry-cache` | `flat-cache` |
| `flat-cache` | `rimraf` |
| `rimraf` | `glob` |
| `glob` | Ignore-pattern handling advisory. [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) |
| `minimatch` | Pattern complexity and escaping advisories. [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249), [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) |

npm recommends major upgrades of ESLint and TypeScript ESLint to address the chains. Those migrations require reviewing the lint configuration and are deferred. These dependencies process developer-controlled paths and patterns during linting.

The Vite host allowlist and loopback binding were already restricted and remain in place. The static headers include CSP, referrer policy, content type protections and permissions policy. The built theme script's hash matched the CSP. Actual enforcement depends on deploying to a host that interprets the header file, and remains unverified.

## G. Performance assessment

The prior default failure reproduced in the same test during an interim single-worker run at 231 ms. A CPU profile of ten oversized analyses on the recovered baseline attributed 1,164 sampled hits to the leet-detection regex and 49 to URL scanning. The repeated-letter tail of the leet regex was attempted at each position inside a long letter run. Restricting where that branch starts removed redundant suffix scans without increasing the timing limit. Profiling supports an algorithmic contribution to the observed failure. Parallel scheduling can add variance, and its independent contribution was not isolated.

For the controlled comparison, both sources were bundled as Node CommonJS. Each fixture had five untimed warmups per implementation and 30 measured runs in alternating order in one Node process. Time and report ID were fixed. Times are milliseconds, and p95 is the 29th ordered measurement. These engine microbenchmarks exclude browser rendering.

| Fixture | Baseline median / p95 / max | Phase 1 median / p95 / max |
| --- | --- | --- |
| Ordinary parcel message | 0.33 / 1.61 / 1.70 | 0.36 / 1.21 / 1.93 |
| 200,000 repeated letters, capped at 10,000 | 143.48 / 158.37 / 159.45 | 5.06 / 6.47 / 7.92 |
| Bounded mixed text, approximately 9,000 characters | 10.08 / 23.30 / 23.32 | 8.24 / 12.52 / 17.32 |

The final default and single-worker suites also passed the unchanged timing guards. The three emitted JavaScript chunks grew from 203.78 kB to 292.35 kB gzip in total. Public suffix data, runtime parsing and dependency upgrades increase the initial download. The build emits two informational Rollup warnings about dependency comment annotations that are stripped from Zod. No Web Worker was required.

## H. Dependency changes

| Dependency | Change and justification |
| --- | --- |
| `tldts` 7.6.5 | Adds locally bundled public-suffix parsing including private suffixes. |
| `zod` 4.6.7 | Adds runtime validation of typed, nested persisted reports and imported JSON. |
| Vite 5.4.21 → 6.4.6; React plugin 4.3.x range → 4.7.0 | Vite's vulnerable paths had no patched v5 release in the registry. The compatible React plugin keeps the existing build stack. |
| Vitest 2.1.9 → 4.1.12 | Registry advisory ranges covered the prior major and required a patched 4.1.x release. |
| React Router DOM 6.x → 7.18.7 | Same-major releases remained within advisory ranges. Hash routing and assessment navigation passed regression tests. |
| `cross-spawn`, `ws` | Compatible overrides select patched minors used in lint and test tooling. |
| `vite-plugin-pwa` | Removed unused package and Workbox dependency tree. The app had no configured service worker. |

## I. Acceptance checklist

| Criterion | Status | Evidence |
| --- | --- | --- |
| Correct scoring mathematics | PASS | Exact two-weight aggregation returns 51 and output remains bounded. |
| Accurate category aggregation | PASS | Duplicate ID, combination coverage, empty category and non-finite inputs are tested. |
| Scoped recognized-domain checks | PASS | Mixed-domain regression retains independent URL findings, even when a recognized URL comes first. |
| Invalid URL handling | PASS | Malformed port and unsupported scheme regressions and the existing URL suite pass. |
| No automatic destination requests | PASS | URL analysis uses local parsing and UI URL rows are inert text. |
| Nested storage and export redaction | PASS | Tests inspect the serialized report, matched slices, clipboard, PNG source and JSON fallback. |
| Scoped contextual mitigation | PASS | Uppercase, multiple clauses, credential lists and independent requests have regression checks. |
| Storage failure handling | PASS | Bad schema or JSON, quota, failed deletion, unavailable storage and malformed import tests pass. |
| Consistent historical reports | PASS | Reopen test preserves the stored engine version. Reopening by ID uses the saved assessment. |
| Stale results and partial inputs | PASS | UI test verifies stale controls disappear and truncated input is announced. |
| Existing functionality | PASS | Baseline regression suite preserved with updated expectations for intentional OTP/PSL semantics. |
| Local-first architecture | PASS | Engine remains DOM-independent and state/export stay on-device. |
| Paid services omitted | PASS | Manifest and source contain no mandatory API or backend. |
| Dependency security disposition | PASS | No production, high or critical audit entries. Moderate development findings are documented. |
| Critical correction coverage | PASS | Scoring, domain, redaction, mitigation, storage, state and offset paths have regression checks. |
| Applicable automated tests | PASS | 316 pass in default and single-worker configurations. |
| Timing instability investigated | PASS | Earlier failure, interim reproduction, profile, controlled comparison and unchanged limits recorded. |
| Type checking | PASS | `npm run typecheck` passed. |
| Lint | PASS | `npm run lint` passed. |
| Production build | PASS | `npm run build` generated the static bundle and header file. |
| Browser rendering | PASS | Cloud Chromium displayed Analyze and a built-in sample's results. |
| Documentation accuracy | PASS | Setup, architecture, privacy, reporting, roadmap and limits are described. |
| Remaining limitations recorded | PASS | See F and J. |
| GitHub-hosted CI | UNVERIFIED | Workflow is local, with equivalent commands run in Cloud. |
| Hosted header enforcement | UNVERIFIED | Built CSP hash checked. No hosting target exercised. |
| PNG pixels and clipboard behavior across browsers | UNVERIFIED | Automated tests inspect the redacted PNG source, JSON payloads and fallback behavior. No cross-browser export verification was performed. |
| Mobile and keyboard accessibility sweep | UNVERIFIED | The Chromium sample and component tests passed. A dedicated responsive and keyboard sweep remains open. |
| Independent detector benchmark | NOT APPLICABLE | Phase 1 uses the unchanged internal corpus. |

## J. Remaining technical debt

- Extend detector coverage with independent, diverse and consented data. The current thresholds are heuristic, and warning parsing handles limited phrasing.
- Validate hosted response headers, browser PNG behavior across engines, and mobile and keyboard flows before a production review.
- Schedule lint-stack migration to remove the remaining advisory chains. The owner needs to select a license.
- Legacy histories that cannot be safely migrated require explicit cleanup of site data or browser storage recovery. Concurrent tabs still use browser local storage semantics, so simultaneous edits can race.
- Pattern masking, target reputation and authentication remain limited by the local-first architecture. No network reputation, ML, worker, OCR, offline installer or extension was added.

## K. Project ratings

These are engineering judgments based on the verified scope.

| Area | Rating | Evidence |
| --- | --- | --- |
| Innovation | 7/10 | Local explainable fraud triage with evidence and contextual scoring. |
| Technical complexity | 8/10 | Rules, Unicode offset mapping, static URL analysis and validated persistence. |
| Functionality | 8/10 | Analyze, history and redacted exports tested. Additional scanner modes are deferred. |
| Code quality | 8/10 | Strict typing and regression coverage. Context heuristics still need care. |
| Architecture | 8/10 | Independent engine, local report boundary and modular UI. |
| UI/UX | 7/10 | Understandable evidence, risk and history presentation. Manual responsive/accessibility coverage is limited. |
| Security | 8/10 | Scoped trust checks, inert links, least-permission CI and clean production audit. Hosted controls still need validation. |
| Privacy | 8/10 | Local processing and one redaction policy. Pattern masking and local storage have limits. |
| Performance | 8/10 | Oversized-input benchmark and existing guards support current limits. No browser performance budget was measured. |
| Reliability | 8/10 | 316 tests and controlled failure handling. Cross-tab consistency remains open. |
| Scalability | 6/10 | Static client and bounded input scale distribution. The engine stays synchronous on-device. |
| Real-world usefulness | 7/10 | Strong explanatory triage. Real-world sensitivity and false-positive rates remain unmeasured. |
| Portfolio value | 9/10 | Demonstrates engineering recovery, defensive design, testing and measured verification. |
| Hackathon potential | 8/10 | Working browser demo with concrete local privacy and explainability. |
| Production readiness | 7/10 | Clean build and strong local evidence. Hosted checks, independent evaluation and wider browser coverage remain open. |

## L. Phase 2 recommendation

Start with an independent evaluation protocol and error taxonomy. Then add and measure higher-value detection signals against the reported false-positive and false-negative cases. Keep the framework-independent engine and on-device privacy boundary. Phase 2 requires separate approval.

## M. Cloud delivery and proposed PR summary

**Title** — Correct ScamLens scoring, privacy and reliability in Phase 1

**Summary** — Fix fractional category scoring and scoped URL/context handling, redact stored and exported assessments, preserve saved analysis when reopening history, invalidate stale results, and add quality gates and project documentation.

**Verification** — Reproducible lockfile install, 316 tests in default and single-worker runs, five dataset assertions, typecheck, lint, build, Chromium sample analysis and comparative timing measurements.

Review `phase-1/development` against the recovery commit `93ebcfd`. The separate branch is the authorized preservation target. The review package is generated from the same commit. Phase 2 remains pending independent review and explicit approval.
