import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { analyze } from '../engine/analyze';
import { MAX_INPUT_LENGTH } from '../engine/normalize';
import { loadState } from '../storage/historyStore';
import type { AnalysisResult } from '../engine/types';
import { InputPanel } from '../components/analyze/InputPanel';
import { ResultsPanel } from '../components/results/ResultsPanel';
import { browserAnalysisClient } from '../worker/client';
import { isWholeInputUrl } from '../engine/url/parseUrls';
import { SAMPLES } from '../data/samples';

const EMPTY_HINT = 'Nothing has been analysed yet. Paste a message above and press Analyze.';

export function AnalyzePage({ result, setResult }: {
  result: AnalysisResult | null; setResult: Dispatch<SetStateAction<AnalysisResult | null>>;
}): JSX.Element {
  const location = useLocation();
  const [text, setText] = useState(result?.inputText ?? '');
  const [error, setError] = useState<string>('');
  const [notice, setNotice] = useState<string>('');
  const panelRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<'message' | 'url'>(result?.inputType ?? 'message');
  const [processing, setProcessing] = useState(false);
  const [client] = useState(browserAnalysisClient);
  useEffect(() => () => client.cancel(), [client]);

  const [partial, setPartial] = useState(result?.inputTruncated ?? false);
  const [historical, setHistorical] = useState(result !== null && 'reportVersion' in result);
  const investigating = location.pathname === '/investigation';

  const editInput = (candidate: string): void => {
    client.cancel();
    setProcessing(false);
    setPartial(candidate.length > MAX_INPUT_LENGTH);
    setText(candidate.slice(0, MAX_INPUT_LENGTH));
    setResult(null);
    setHistorical(false);
    setNotice('');
    setError('');
  };

  const runAnalysis = useCallback((candidate: string, truncated = false, inputMode: 'message' | 'url' = 'message'): void => {
    if (!candidate.trim()) return;
    setResult(null);
    setHistorical(false);
    setNotice('');
    setError('');
    if (inputMode === 'url' && (truncated || !isWholeInputUrl(candidate))) {
      setError('Enter a single complete URL, or use Message mode for surrounding text.');
      return;
    }
    const done = (assessment: AnalysisResult) => {
      setProcessing(false);
      setResult({ ...assessment, inputTruncated: truncated || assessment.inputTruncated });
    };
    const failed = () => {
      setProcessing(false);
      setError('Analysis could not finish. Reload the scanner or try again.');
    };
    if (typeof Worker === 'undefined') {
      // Older environments can still assess a bounded input using the same engine.
      try { done(analyze(candidate.slice(0, MAX_INPUT_LENGTH))); } catch { failed(); }
      return;
    }
    setProcessing(true);
    client.run(candidate.slice(0, MAX_INPUT_LENGTH), done, failed);
  }, [client, setResult]);

  useEffect(() => {
    const state = location.state as { scanId?: string; reanalyze?: boolean } | null;
    const scanId = state?.scanId;
    if (typeof scanId !== 'string') return;
    const loaded = loadState();
    const scan = loaded.ok ? loaded.value.scans.find((item) => item.id === scanId) : undefined;
    if (scan) {
      client.cancel();
      setProcessing(false);
      setMode(scan.inputType);
      setText(scan.inputText);
      setPartial(scan.inputTruncated ?? false);
      if (state?.reanalyze) {
        runAnalysis(scan.inputText, scan.inputTruncated ?? false, 'message');
        return;
      }
      setResult(scan);
      setHistorical(true);
      setError('');
    } else {
      setResult(null);
      setHistorical(false);
      setError('The saved assessment is unavailable.');
    }
  }, [location.state, client, runAnalysis, setResult]);

  const handleAnalyze = () => runAnalysis(text, partial, mode);
  const handleTrySample = (sampleText: string): void => {
    editInput(sampleText);
    setMode('message');
    runAnalysis(sampleText, false, 'message');
  };

  const handleClear = (): void => {
    editInput('');
  };

  return (
    <div className="workspace-page scanner-page">
      <header className="page-heading">
        <h1>{investigating ? 'Investigation' : 'Scanner'}</h1>
        <p>{investigating ? 'Review the assessment, source evidence and next steps.' : 'Inspect a message or link and see the evidence behind its risk assessment.'}</p>
      </header>
      <div className={`scanner-grid ${investigating ? 'investigation-grid' : ''}`} onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !processing) {
          event.preventDefault();
          handleAnalyze();
        }
      }}>
      <div className="scanner-input">
        <div className="mode-tabs" role="group" aria-label="Input mode">
          <button type="button" aria-pressed={mode === 'message'} onClick={() => { setMode('message'); setError(''); }}>Message</button>
          <button type="button" aria-pressed={mode === 'url'} onClick={() => { setMode('url'); setError(''); }}>URL</button>
        </div>
        <InputPanel
          value={text}
          onChange={editInput}
          onAnalyze={handleAnalyze}
          onClear={handleClear}
          onTrySample={handleTrySample}
          hasResult={result !== null}
          mode={mode}
          processing={processing}
          onCancel={() => { client.cancel(); setProcessing(false); setNotice('Analysis cancelled.'); }}
        />
      </div>

        <div className="min-w-0">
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
          {processing ? <div className="studio-empty" role="status"><span className="analysis-spinner" /><h2>Analysing locally</h2><p>Checking patterns, context and URL structure.</p></div> : result ? (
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
            <div className="studio-empty" role="status">
              <div className="studio-glyph" aria-hidden="true">◎</div>
              <h2>Investigation Studio</h2>
              <p>{EMPTY_HINT}</p>
              <div className="studio-flow" aria-hidden="true"><span>Risk index</span><span>Evidence</span><span>Next steps</span></div>
            </div>
          )}
        </div>
      </div>
      {!result && !processing && (
        <section className="quick-examples" aria-labelledby="example-title">
          <header><div><h2 id="example-title">Try an example</h2><p>Explore how different signals shape an assessment.</p></div><Link to="/about">Safety guide →</Link></header>
          <div className="example-grid">
            {[0, 1, SAMPLES.length - 2].map((i, index) => (
              <button type="button" key={SAMPLES[i].id} onClick={() => handleTrySample(SAMPLES[i].text)}>
                <span className="example-mark" aria-hidden="true">{['◈', '⌁', '▣'][index]}</span>
                <span><strong>{['Credential request', 'Account notice', 'Bank transaction'][index]}</strong><small>{['Review a request for a code', 'Inspect urgency and links', 'Compare an informational alert'][index]}</small></span>
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
