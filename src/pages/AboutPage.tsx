/**
 * The About page.
 *
 * Explains what ScamLens is, how the score is built, what it cannot do, and the
 * privacy promise. Phase 4 adds the accuracy table and the full worked example.
 */

export function AboutPage(): JSX.Element {
  return (
    <div className="workspace-page learn-page">
      <header className="page-heading"><h1>About ScamLens</h1><p>Understand the assessment and verify suspicious requests independently.</p></header>

      <section className="mt-6 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">What it is</h2>
        <p className="leading-relaxed text-slate-700 dark:text-slate-200">
          ScamLens reads a message, email, SMS or URL and estimates how closely it matches patterns that are
          commonly used in fraud. Every warning it gives names the phrase that triggered it and explains why
          that phrase is suspicious, what a legitimate sender would have done instead, and what to do about
          it.
        </p>
        <p className="leading-relaxed text-slate-700 dark:text-slate-200">
          The score is a <strong>heuristic risk index</strong>. Verify unfamiliar requests through an independent channel, even when the score is low.
        </p>
      </section>

      <section className="workspace-panel mt-5 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">How the score works</h2>
        <p className="leading-relaxed text-slate-700 dark:text-slate-200">
          The engine holds a set of weighted rules across nine categories. Each signal contributes a weight
          between 0 and 1, and the contributions are combined with a <em>noisy-OR</em>:
        </p>
        <p className="rounded-lg bg-slate-100 p-3 font-mono text-sm dark:bg-slate-800">
          risk = 1 − (1 − w₁) × (1 − w₂) × (1 − w₃) …
        </p>
        <p className="leading-relaxed text-slate-700 dark:text-slate-200">
          Because the terms are multiplied rather than added, one weak signal cannot push the score up on its
          own, but several independent weak signals accumulate quickly. Signals that are only suspicious in
          combination add a further boost, and evidence that the message is a warning rather than a request
          reduces the score again. Every step is listed in the <strong>Show the math</strong> section so you
          can see exactly what produced the number.
        </p>
      </section>

      <section className="workspace-panel mt-5 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">What it cannot do</h2>
        <ul className="list-inside list-disc space-y-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-200">
          <li>
            It does not visit links. URL checks look only at the shape of an address — its domain, its
            characters and its structure — never at a site&apos;s live reputation.
          </li>
          <li>
            It does not recognise a brand&apos;s real messaging channel. A message that looks exactly like a
            bank alert is still only a message.
          </li>
          <li>
            It has no access to your accounts, so it cannot tell you whether a transaction really happened.
          </li>
          <li>
            The English-led rules cover some Romanized Hindi expressions and selected Hindi credential requests. Coverage varies by phrasing.
          </li>
        </ul>
      </section>

      <section className="workspace-panel mt-5 space-y-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Privacy</h2>
        <p className="leading-relaxed text-slate-700 dark:text-slate-200">
          ScamLens is a static web app. There is no backend and no analytics. Your text is processed by
          JavaScript in your own browser and never sent anywhere. History is saved only when you choose to save a report. Saved and exported reports use pattern-based masking. Review an export before sharing it. Clearing site data removes local history.
        </p>
      </section>
      <section className="workspace-panel space-y-3">
        <h2>Verify a request independently</h2>
        <ul className="list-inside list-disc space-y-2 text-sm">
          <li>Use a number printed on your card or an app you already use. Leave contact details in the message untouched.</li>
          <li>If you opened a link, close it. If a file downloaded, leave it unopened.</li>
          <li>If you shared a password, open the affected service separately, change the password and review recent sign-ins.</li>
          <li>If you paid, contact your bank or payment provider promptly through its official app. Keep transaction references and report through an official channel for your location.</li>
        </ul>
      </section>
    </div>
  );
}
