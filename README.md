# ScamLens

ScamLens is a browser-based scam risk analyzer for pasted messages, emails, SMS and URLs. It highlights the evidence behind its verdict and shows how the heuristic risk index was calculated. Analysis uses a bundled rule set and runs on the device. The app has no backend, paid service, analytics or account requirement.

## Run in Codex Cloud

Use Node.js 24 and npm. From the project checkout:

```sh
npm ci
npm run dev
```

The development server listens at `127.0.0.1:5173` on the Cloud machine. Open it in the Cloud browser. The loopback binding and explicit host allowlist are intentional. Keep development servers private.

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm test` | Run the automated suite once |
| `npm run test:watch` | Rerun tests as files change |
| `npm run test:dataset` | Evaluate the bundled labeled corpus |
| `npm run typecheck` | Run TypeScript checks |
| `npm run lint` | Run ESLint |
| `npm run build` | Check types and generate `dist/` |
| `npm run preview` | Serve a local build for verification |
| `npm run format` | Format the selected source and test files |

## Workspace

- **Scanner** accepts pasted messages and single URLs, with examples and a keyboard shortcut. Analysis runs in a dedicated worker when supported.
- **Investigation** shows a risk index, filterable evidence, source excerpts, URL structure, uncertainty and next steps.
- **Casebook** stores explicitly saved redacted assessments, with date, category and risk filters, reanalysis and local JSON import/export.
- **Overview**, **Analytics**, **Learn & Safety**, and **Settings** provide local summaries, defensive guidance, and theme, motion, and detail preferences.

See the [engineering report](docs/PHASE-2-3-REPORT.md), [rule catalog](docs/RULE-CATALOG.md), and [Phase 1 baseline](docs/PHASE-1-REPORT.md).

## Architecture and scoring

- `src/engine/` is a framework-independent pipeline. It caps input at 10,000 UTF-16 code units, folds targeted Unicode and obfuscation forms, tracks original evidence offsets, runs heuristic rules, and parses HTTP(S) addresses locally.
- `src/engine/url/` uses WHATWG URL parsing for the destination and a bundled public suffix list for domain boundaries. Recognition is informational. Structural scores apply per URL, and shortened destinations stay unknown.
- `src/components/` and `src/pages/` present the current analysis, saved assessments and controls. Editing the message clears its previous results.
- `src/storage/` validates persisted assessments and builds redacted copies with report version and engine version metadata. Reopening an assessment displays the saved output.

Each distinct rule and boost contributes its strongest valid weight. Noisy-OR combines weights as `1 − product(1 − w)`. Context can exclude a finding or scale the combined index, and the totals are rounded at the display boundary. Category indices include their own findings and participating boosts. They can overlap and are unsuitable for summing into a total. These scores are heuristics. The app cannot establish sender identity, verify site reputation or determine the probability of fraud.

## Privacy and security

ScamLens treats submitted URLs as text. It does not open them or send them to a reputation service. Shortened URLs are not expanded. Raw input is kept in page memory during analysis. History saving is manual and limited to 100 assessments per browser origin. JSON copies, downloads and PNG summaries use the same redaction policy. Review shared reports for personal details that the patterns miss. See [PRIVACY.md](PRIVACY.md) and [SECURITY.md](SECURITY.md).

## Verification and limitations

Use the quality commands above before proposing a change. For browser verification on a Cloud machine with Playwright and Chromium available, start the app and run `node scripts/smoke-browser.cjs`. Set `SCAMLENS_SMOKE_ORIGIN` to a different local listener if needed. Set `SCAMLENS_AXE` to a local axe-core script to include automated accessibility checks. The [Phase 1 engineering report](docs/PHASE-1-REPORT.md) records results, methodology and remaining limitations. The 95-message in-repository dataset is a regression check. Real-world accuracy, language coverage beyond the current rules, and classification on independent corpora remain open evaluation questions.

The static build includes `_headers` for hosts that support that file. Hosting must enforce equivalent response headers where the file is unsupported. The configuration permits inline styles used by the existing chart components. Updating the inline theme initialization in `index.html` also requires updating its CSP hash. Development and Vite preview do not apply the hosting header file.

## Roadmap

| Phase | Scope |
| --- | --- |
| 0 | Recovery and Cloud setup |
| 1 | Correctness, privacy, security and reliability |
| 2 | Structured evidence, selected Hindi detection, local worker, and synthetic evaluation |
| 3 | Workspace, private Casebook, local analytics and accessibility checks |
| 4 | Additional scanner inputs |
| 5 | Evaluate on-device ML |
| 6 | Evaluate extension and offline support |
| 7 | Production and deployment readiness |

The repository owner must select a software license.
