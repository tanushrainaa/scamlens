import type { ReactNode } from 'react';

interface ResultSectionProps {
  /** Stable id, also used as the anchor target. */
  id: string;
  title: string;
  /** Optional one-line description shown under the heading. */
  description?: string;
  children: ReactNode;
}

export function ResultSection({ id, title, description, children }: ResultSectionProps): JSX.Element {
  const headingId = `${id}-heading`;

  return (
    <section aria-labelledby={headingId} id={id} className="scroll-mt-24">
      <h3
        id={headingId}
        className="flex items-center gap-3 text-base font-semibold text-slate-900 dark:text-slate-100"
      >
        {title}
      </h3>
      {description ? (
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{description}</p>
      ) : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}
