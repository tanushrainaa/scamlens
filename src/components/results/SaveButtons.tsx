/**
 * Section 10 — save, copy and download.
 *
 *   Save    → masked copy goes into local history (`scamlens:v1`).
 *   Copy    → the redacted analysis JSON goes to the clipboard.
 *   Download → a redacted PNG report, falling back to redacted JSON.
 *
 * None of these make a network request.
 */

import { useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import type { AnalysisResult } from '../../engine/types';
import { redactReport } from '../../storage/report';
import { addScan, loadState, saveState } from '../../storage/historyStore';

interface SaveButtonsProps {
  result: AnalysisResult;
  /** Called after a successful save so the page can confirm it. */
  onSaved: (message: string) => void;
}

export function SaveButtons({ result, onSaved }: SaveButtonsProps): JSX.Element {
  const [status, setStatus] = useState<string>('');
  const active = useRef(false);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, [result]);

  const flash = (message: string): void => {
    setStatus(message);
  };

  const handleSave = (): void => {
    const loaded = loadState();
    if (!loaded.ok) {
      flash(`Could not save: ${loaded.reason}`);
      return;
    }
    const stored = redactReport(result);
    const next = addScan(loaded.value, stored);
    const saved = saveState(next);
    if (saved.ok) {
      flash('Saved with personal data masked by detected patterns.');
      onSaved(stored.id);
    } else {
      flash(`Could not save: ${saved.reason}`);
    }
  };

  const handleCopy = async (): Promise<void> => {
    const payload = JSON.stringify(redactReport(result), null, 2);
    try {
      await navigator.clipboard.writeText(payload);
      flash('Analysis JSON copied to clipboard.');
    } catch {
      if (!active.current) return;
      if (copyFallback(payload)) {
        flash('Analysis JSON copied to clipboard.');
      } else {
        flash('Copy failed — your browser blocked the clipboard.');
      }
    }
  };

  const handleDownload = async (): Promise<void> => {
    const report = redactReport(result);
    const staging = document.createElement('div');
    staging.setAttribute('aria-hidden', 'true');
    Object.assign(staging.style, { position: 'fixed', left: '-10000px', top: '0' });
    const node = document.createElement('article');
    node.textContent = [
      'ScamLens · Redacted analysis',
      `Assessment: ${new Date(report.createdAt).toLocaleString()} · Engine ${report.engineVersion}`,
      `Heuristic risk index: ${report.score}/100 (${report.verdict})`,
      ...(report.inputTruncated ? ['Partial input: only the retained prefix was analysed.'] : []),
      report.inputText,
      ...report.findings.map((finding) => finding.label + ': ' + finding.explanation),
      'Recommended actions',
      ...report.actions,
      'This report uses a heuristic index. Sender identity and destination reputation are unverified. Review for private details before sharing.',
    ].join('\n\n');
    Object.assign(node.style, {
      width: '720px',
      padding: '24px', background: '#fff', color: '#0f172a',
      font: '16px system-ui', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere',
    });
    staging.appendChild(node);
    document.body.appendChild(staging);
    try {
      const dataUrl = await toPng(node, { skipFonts: true });
      if (!active.current) return;
      downloadDataUrl(dataUrl, `scamlens-${result.id}.png`);
      flash('Saved a PNG snapshot of this analysis.');
    } catch {
      if (!active.current) return;
      const payload = JSON.stringify(report, null, 2);
      downloadDataUrl(
        `data:application/json;charset=utf-8,${encodeURIComponent(payload)}`,
        `scamlens-${result.id}.json`,
      );
      flash('Image capture failed — downloaded the JSON instead.');
    } finally {
      staging.remove();
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={handleSave}
        className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
      >
        Save to history
      </button>
      <button
        type="button"
        onClick={() => {
          void handleCopy();
        }}
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        Copy JSON
      </button>
      <button
        type="button"
        onClick={() => {
          void handleDownload();
        }}
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
      >
        Download
      </button>
      <p className="basis-full text-xs text-slate-600 dark:text-slate-400">
        Saved and exported reports use pattern-based masking. Review them before sharing.
      </p>
      {status ? (
        <span role="status" className="text-sm text-slate-600 dark:text-slate-300">
          {status}
        </span>
      ) : null}
    </div>
  );
}

/** Clipboard fallback for browsers that block `navigator.clipboard`. */
function copyFallback(text: string): boolean {
  const area = document.createElement('textarea');
  try {
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

/** Trigger a browser download from a data URL. */
function downloadDataUrl(dataUrl: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = dataUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}
