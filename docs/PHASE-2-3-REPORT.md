# ScamLens Phases 2 and 3 engineering report

## A. Executive summary

The isolated Cloud branch `phase-2-3/intelligence-and-redesign` starts at verified Phase 1 commit `d56da1527b55c60e5fdc3f5ae9445865d61580d2`. The upgrade adds filterable source evidence, selected Hindi credential-request detection, a cancellable local worker, and a responsive investigation workspace. Casebook, analytics, and settings use browser-local data. Existing score thresholds, the benchmark corpus, and the Phase 1 redaction boundary were retained.

## B. Detection-engine improvements

- **Evidence.** A versioned projection connects rule identity, effective weight, severity, source, UTF-16 ranges, related entity IDs, mitigation context and limitations. Evidence derives from the saved assessment's findings, so legacy reports keep their original score. Redacted reports reconstruct evidence from masked text and store ranges rather than additional raw entity values.
- **Rules and context.** See the [rule catalog](RULE-CATALOG.md) for registry-derived metadata. The selected Hindi rule recognizes explicit requests to disclose authentication codes. Contextual processing prevents those requests from being reduced as informational. Quotation notes appear when every retained range of a finding is within a bounded quotation. Quotations do not erase evidence or lower the score. Distinct rules can still correlate.
- **Uncertainty.** Assessment describes signal count, categories, mitigations, unverified identity, destination limitations, and partial input where applicable. The score remains a heuristic. Short inputs display an insufficient-information state.
- **URL intelligence.** Labeling identifies the registrable domain within the host and shows available protocol, internationalized hostname and shortener status. Existing structural checks and original source offsets are preserved. New report fields are optional for compatibility. Known brands and structural checks cannot establish destination reputation. A scheme-less candidate is assessed with the parser's HTTPS default.
- **Entities.** Local bounded matching marks possible domains, organization names, emails, phone and payment references, amounts, time references and requested actions. Entity references identify a range and type, and cannot confirm anyone's identity. Coverage is selective.
- **Language.** Existing English and Romanized Hindi tests are preserved. Added Devanagari cases cover a code request, legitimate notification, offset remapping and contextual distinction. The English interface and targeted phrase support do not establish comprehensive multilingual coverage.

## C. UI and UX

- Desktop sidebar, compact mobile menu, visible active destination and skip link.
- Scanner with Message and URL modes, paste, input cap, examples, keyboard shortcut, cancellation and local processing status.
- Investigation Studio with an immediate verdict and next action, accessible gauge and category bars, original highlights, filterable evidence and selectable excerpts, URL structure, expandable scoring and contextual safety guidance.
- Casebook with local search, date/category/risk filters, sorting, saved assessments, explicit reanalysis, validated JSON import/merge, redacted export, deletion and clear-all confirmation.
- Analytics use saved records only. Empty views explain how data appears. Settings persist system/light/dark, reduced-motion and technical details preferences. Saving remains explicit and the retention cap remains 100 reports.
- Learn & Safety covers independent verification and next steps after sharing information, opening a link or paying. The onboarding note can be dismissed. Report downloads include masked assessment details, time, version, recommended actions and limitations.

## D. File inventory

| Area | Changes |
| --- | --- |
| Engine | Modified `src/engine/analyze.ts`, `mitigations.ts`, `types.ts`, `rules/index.ts`, and `url/analyzeUrl.ts`. Added `intelligence.ts` and `rules/hindi.ts`. |
| Worker | Added `src/worker/analysis.worker.ts`, `client.ts`, and `protocol.ts`. |
| Application | Modified `src/App.tsx`, `src/index.css`, `src/hooks/useTheme.ts`, `src/pages/AnalyzePage.tsx`, `HistoryPage.tsx`, and `AboutPage.tsx`. Added `src/pages/WorkspacePage.tsx`. |
| Components | Modified `src/components/analyze/InputPanel.tsx`, `layout/Header.tsx`, `privacy/Disclaimer.tsx` and `PrivacyBanner.tsx`. Results components changed: `CategoryBar.tsx`, `ExplanationCards.tsx`, `HighlightedText.tsx`, `ResultSection.tsx`, `ResultsPanel.tsx`, `SaveButtons.tsx`, `UrlTable.tsx`, and `scroll.ts`. Added `ContextGuidance.tsx` and `EvidenceExplorer.tsx`. |
| Storage | Modified `src/storage/report.ts` and `reportSchema.ts`. Added `localMetrics.ts`. |
| Config and tests | Updated `index.html`, `public/_headers`, `vite.config.ts`, `package.json`, and lockfile. Updated `analyze.page`, `engine` and `history.page` tests. Added `tests/intelligence.test.ts`, `tests/fixtures/challenge.ts`, and `scripts/smoke-browser.cjs`. |
| Documentation | Updated `README.md` and `PRIVACY.md`. Added this report, the rule catalog and eight screenshots in `docs/screenshots/`. No tracked files removed. |

## E. Test results

| Check | Phase 1 baseline | Phases 2–3 |
| --- | --- | --- |
| Lockfile install, type check, lint and build | Pass | Pass |
| Vitest default | 316 passed | 326 passed across 11 files |
| Vitest single-worker | 316 previously passed | 326 passed |
| Internal dataset at score ≥60 | TP 55, TN 40, FP 0, FN 0 | TP 55, TN 40, FP 0, FN 0 |
| Internal dataset at score ≥30 | Accuracy 97.9%, precision 96.5%, recall 100%, F1 98.2% | Same |
| Synthetic challenge at score ≥60 | TP 2, TN 4, FP 0, FN 1 | TP 3, TN 4, FP 0, FN 0 |

The synthetic challenge contains seven labeled examples and two ambiguous examples excluded from metrics. Baseline accuracy was 85.7%, precision 100%, recall 66.7%, and F1 80%. In the upgrade all seven labeled examples were classified correctly. The changed case is a direct Hindi authentication-code request, now 65/100 instead of 0/100. Three Hindi, one Hinglish, and three English examples are too few to infer language-level accuracy.

The scripted Chromium smoke test uses the actual app to exercise the worker, analysis, navigation, PNG export, Casebook search, clear, export, import, reanalysis and persisted theme. Widths checked were 360, 390, 768, 1024, 1440 and 1920 px. It exercised keyboard activation of the mobile menu and the scanner shortcut. Axe checks on light scanner, dark settings and mobile scanner found zero violations after two contrast fixes. These checks sample the interface and do not certify WCAG compliance.

## F. Performance

Both engine versions were bundled with esbuild in Cloud and timed in one Node process. Five untimed warmups preceded 30 interleaved runs per fixture with frozen time and ID. Times are milliseconds and exclude browser processing and rendering.

| Fixture | Baseline median / p95 | Upgrade median / p95 |
| --- | ---: | ---: |
| Ordinary parcel notification | 0.24 / 0.48 | 0.19 / 0.42 |
| Oversized repeated letters | 4.65 / 5.43 | 4.63 / 5.50 |
| Bounded mixed text | 8.11 / 26.60 | 8.15 / 14.73 |

The engine timing changes are small at the median. Worker processing moves bounded analysis off the main thread. Each active request has one worker and terminates on completion, cancellation or replacement, so startup has a cost per run. Browser smoke verifies real worker creation and unit tests cover stale replies. Independent UI latency and heap profiling remain open.

The Phase 1 build emitted 292.35 kB gzip across three JavaScript chunks. This build emits approximately 194 kB gzip of main JavaScript, around 2 kB gzip for the lazy workspace route and a 223 kB uncompressed worker chunk fetched separately. The worker and bounded older-browser fallback both contain the engine. Removing Recharts reduced the main bundle. Report redaction adds bounded evidence metadata, and Casebook remains capped at 100 records. No storage quota benchmark was performed.

## G. Security and privacy

The targeted review and regression run covered scoped trust, scoring, stale responses, report redaction, cap enforcement and stored snapshots. The local worker receives bounded input through typed messages. The app renders user URLs as inert text. The smoke test observed no external requests and no page errors during its flows. The new engine and workspace add no backend, production dependency or paid service. Recharts was removed.

The registry audit still reports 11 moderate lint-only toolchain entries and zero production findings. The roots and affected packages are documented in the [Phase 1 report](PHASE-1-REPORT.md). The app uses bundled worker assets. The static headers include `worker-src 'self'` and the updated theme bootstrap hash. Hosted enforcement depends on the host. Redaction is pattern-based and users should review downloads before sharing. No encryption at rest is claimed. Official India-specific reporting resources were omitted because the Cloud proxy blocked verification of the official portal. The in-app guidance directs users to known institution channels.

## H. Screenshots

Screenshots show the running app with synthetic or built-in examples only.

- [Overview](screenshots/overview-light.png)
- [Scanner in light theme](screenshots/scanner-light.png)
- [Investigation Studio](screenshots/investigation-light.png)
- [Casebook](screenshots/casebook-light.png)
- [Local analytics](screenshots/analytics-light.png)
- [Settings in dark theme](screenshots/settings-dark.png)
- [Scanner in dark theme](screenshots/scanner-dark.png)
- [Scanner at 390 px](screenshots/scanner-mobile.png)

## I. Acceptance checklist

| Criterion | Status | Evidence |
| --- | --- | --- |
| Structured evidence and score/redaction compatibility | PASS | Versioned projection, round-trip test and source selection. |
| Contextual detection and organization | PASS | Bounded quotes, Hindi action scope, unchanged benchmark, complete rule catalog. |
| URL intelligence | PASS | Parsed host and domain display with structural-only caveats and inert content. |
| Entity extraction | PASS | Bound and typed references. Tested for URL, phone and email, with no extra raw fields. |
| Language improvement | PASS | Hindi positive, negation and offset tests. Coverage is narrow. |
| Uncertainty and score claims | PASS | UI tests verify insufficient information and context. Methodology identifies both corpora. |
| Worker and stale-response protection | PASS | Browser observed dedicated workers. Unit tests verify cancellation, failure and stale replies. |
| Detection regression evaluation | PASS | Existing corpus held at 95/95. Separate synthetic challenge reported. |
| Visible workspace redesign | PASS | Running screenshots show the redesigned core pages and both themes. |
| Desktop and mobile navigation | PASS | Route and keyboard menu checks in Chromium. |
| Scanner and Investigation Studio | PASS | Text and URL flows, worker results, evidence filtering and reference model. |
| Risk visualizations | PASS | Gauge uses score, category bars use independent calculated indices, and text alternatives are present. |
| Casebook | PASS | Search, reopen, delete, JSON merge and explicit reanalysis verified. |
| Local analytics | PASS | Counts update when cases clear. Empty state is verified in Chromium. |
| Functional settings and onboarding | PASS | Theme persistence, motion/details option wiring, dismissible privacy note. |
| Safety guidance | PASS | Scenario options provide concrete advice. No unverified reporting contact displayed. |
| Browser and mobile layout | PASS | Six viewport widths, no horizontal overflow in the measured flow. |
| Accessibility checks | PASS | Sampled automated and keyboard checks. Full cross-assistive-technology evaluation remains open. |
| Phase 1 protections, tests, typing, lint, dataset and build | PASS | Equivalent Cloud checks rerun with 326 tests. |
| Dependency audit | PASS | Zero production findings. Remaining moderate lint advisories documented. |
| Local architecture and honest controls | PASS | No mandatory backend, external API, auto-navigation, uploads or placeholder scanning modes. |
| Project documentation | PASS | README, privacy notes, catalog, reproducible smoke and report. |
| Official India reporting references | BLOCKED | Proxy denied verification. Generic independent verification guidance operates locally. |
| Hosted security headers | UNVERIFIED | The built theme hash and worker directive were checked locally. Response headers on a production host were not tested. |
| Cross-browser behavior | UNVERIFIED | The scripted flows ran in Cloud Chromium. Firefox, Safari, screen readers and full manual WCAG evaluation were not exercised. |
| GitHub-hosted checks | See run | The existing quality workflow runs on this branch. [Branch Actions runs](https://github.com/tanushrainaa/scamlens/actions?query=branch%3Aphase-2-3%2Fintelligence-and-redesign) |
| Phase 4 and 5 inputs or models | NOT APPLICABLE | Intentionally deferred. |

## J. Project assessment

These ratings are engineering judgments within the tested scope.

| Area | Rating | Evidence |
| --- | --- | --- |
| Innovation | 8/10 | Private, explainable assessment with source and uncertainty context. |
| Technical complexity | 8/10 | Offset-preserving evidence, versioned reports, workers and local state. |
| Functionality | 8/10 | Core assessment and Casebook flows exercised. Scanner input types remain limited. |
| Code quality | 8/10 | Reuse of Phase 1 engine and report boundaries plus regression tests. |
| Architecture | 8/10 | Framework-independent detection, worker boundary and redacted persistence. |
| UI/UX | 8/10 | Consistent shell, mobile flow, accessible evidence and useful settings. |
| Security | 8/10 | Inert addresses and audited production dependencies. Hosted headers still need verification. |
| Privacy | 8/10 | Local analysis and redacted persistence. Masking is imperfect. |
| Performance | 8/10 | Stable bounded engine timing and asynchronous UI. Worker startup profiling remains open. |
| Reliability | 8/10 | 326 tests plus browser smoke. Browser storage APIs have quota and concurrency limits. |
| Scalability | 7/10 | Static distribution and capped local workload, without cloud synchronization. |
| Real-world usefulness | 7/10 | Actionable triage, pending external validation and fuller language coverage. |
| Portfolio value | 9/10 | Verified engineering, measured evaluation, clear trade-offs and real browser evidence. |
| Hackathon potential | 8/10 | Working privacy-first investigation workflow with immediate demonstrations. |
| Production readiness | 7/10 | Local production build verified. Browser breadth, hosting and independent evaluation remain open. |

## K. Remaining limitations

Heuristic scores use partially correlated rules and uncalibrated weights. Quoted or mixed-context text can still be misinterpreted. Hindi coverage and synthetic data are narrow. There is no verified independent benchmark or sender attribution. Manual saving and always-on masking remain intentional. Interface language selection, automatic history retention policies, and alternative redaction controls were not implemented. Browser storage stays capped and unencrypted. Future work includes profiling worker startup and browser memory and auditing more browser and accessibility combinations.

## L. Future readiness

Evidence IDs, typed source ranges, optional URL structure, a serializable worker boundary and versioned redacted projections prepare for additional local sources. Future OCR, QR and UPI, email analysis, local ML and conversation evidence need explicit schemas, privacy constraints and evaluation. No later-phase scanners, models, service workers, app clients or synchronization are included.

## M. Preservation and proposed pull request

**Title** — Add local ScamLens investigation intelligence and redesigned workspace.

**Summary** — Introduce structured evidence and contextual uncertainty, selected Hindi detection, cancellable worker execution, a redesigned scanner and Investigation Studio, private Casebook, local analytics and functional workspace preferences.

**Verification** — Cloud lockfile install, default and single-worker tests, internal and synthetic evaluations, typecheck, lint, production build, and scripted Chromium verification with six viewport widths and axe samples.

Review the [development branch](https://github.com/tanushrainaa/scamlens/tree/phase-2-3/intelligence-and-redesign) against `d56da15`. The branch preserves the implementation, catalog, report and screenshots in one reviewable history. The screenshots were generated from the Cloud app. The authorization for this preservation step covers only the development branch push. Merging, deployment and starting the next phase require separate approval.
