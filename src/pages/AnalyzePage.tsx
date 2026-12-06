/**
 * The Analyze page: input panel on the left, results on the right.
 *
 * The engine is called synchronously on the button press. A full analysis of a
 * 10,000-character message takes a few milliseconds, so there is no loading
 * state to get wrong — and no async gap in which the input could change.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { analyze } from '../engine/analyze';
import { MAX_INPUT_LENGTH } from '../engine/normalize';
import { loadState } from '../storage/historyStore';
import type { AnalysisResult } from '../engine/types';
import { InputPanel } from '../components/analyze/InputPanel';
import { ResultsPanel } from '../components/results/ResultsPanel';
import { prefersReducedMotion } from '../components/results/scroll';

const EMPTY_HINT = 'Nothing has been analysed yet. Paste a message above and press Analyze.';

export function AnalyzePage(): JSX.Element {
  const location = useLocation();
  const [text, setText] = useState<string>('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const panelRef = useRef<HTMLDivElement>(null);

  const [partial, setPartial] = useState(false);
  const [historical, setHistorical] = useState(false);

  useEffect(() => {
    const scanId = (location.state as { scanId?: string } | null)?.scanId;
    if (typeof scanId !== 'string') return;
    const loaded = loadState();
    const scan = loaded.ok ? loaded.value.scans.find((item) => item.id === scanId) : undefined;
    if (scan) {
      setText(scan.inputText);
      setPartial(scan.inputTruncated ?? false);
      setResult(scan);
      setHistorical(true);
      setError('');
    } else {
      setResult(null);
      setHistorical(false);
      setError('The saved assessment is unavailable.');
    }
  }, [location.state]);

  const editInput = (candidate: string): void => {
    setPartial(candidate.length > MAX_INPUT_LENGTH);
    setText(candidate.slice(0, MAX_INPUT_LENGTH));
    setResult(null);
    setHistorical(false);
    setNotice('');
    setError('');
  };

  const runAnalysis = useCallback((candidate: string, truncated = false): void => {
    const trimmed = candidate.trim();
    if (trimmed.length === 0) {
      setResult(null);
      setError('');
      return;
    }
    setHistorical(false);
    setNotice('');
    try {
      const assessment = analyze(candidate);
      setResult({ ...assessment, inputTruncated: truncated || assessment.inputTruncated });
      setError('');
    } catch {
      setResult(null);
      setError('The analyser stopped unexpectedly. Try again with a shorter message.');
    }
  }, []);

  const handleAnalyze = (): void => {
    runAnalysis(text, partial);
    const target = document.getElementById('result-score');
    if (target) {
      target.scrollIntoView({
        block: 'start',
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
    }
  };

  const handleTrySample = (sampleText: string): void => {
    editInput(sampleText);
    runAnalysis(sampleText);
  };

  const handleClear = (): void => {
    editInput('');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <InputPanel
          value={text}
          onChange={editInput}
          onAnalyze={handleAnalyze}
          onClear={handleClear}
          onTrySample={handleTrySample}
          hasResult={result !== null}
        />

        <div>
          {partial && <p role="status">Only the first 10,000 characters are retained and analysed.</p>}
          {historical && <p role="status">Viewing a saved assessment. Analyze runs a new assessment.</p>}
          {notice ? (
            <p
              role="status"
              className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
            >
              {notice}
            </p>
          ) : null}
          {result ? (
            <ResultsPanel
              key={result.id}
              result={result}
              panel={panelRef}
              onSaved={(id) => setNotice(`Saved to history as ${id.slice(0, 12)}…`)}
            />
          ) : error ? (
            <div
              role="alert"
              className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
            >
              {error}
            </div>
          ) : (
            <div
              role="status"
              className="flex min-h-[18rem] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
            >
              {EMPTY_HINT}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
