import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  clearScans,
  emptyState,
  exportHistoryJson,
  importHistoryJson,
  MAX_SCANS,
  isStorageAvailable,
  loadState,
  removeScan,
  saveState,
  type HistoryState,
} from '../storage/historyStore';
import { CATEGORIES, CATEGORY_LABEL, type Category, type Verdict } from '../engine/types';
import { VERDICT_ORDER, VERDICT_STYLE, formatTimestamp } from '../theme';

function historyWarning(loaded: ReturnType<typeof loadState>): string {
  if (!loaded.ok) return loaded.reason;
  if (loaded.recovered) return 'Some history could not be read. The original storage was preserved.';
  return loaded.warning ?? '';
}

export function HistoryPage(): JSX.Element {
  const navigate = useNavigate();
  const [initial] = useState(loadState);
  const [state, setState] = useState<HistoryState>(() => initial.ok ? initial.value : emptyState());
  const [search, setSearch] = useState('');
  const [verdict, setVerdict] = useState('');
  const [category, setCategory] = useState('');
  const [after, setAfter] = useState('');
  const [sort, setSort] = useState('risk');
  const [clearConfirm, setClearConfirm] = useState(false);
  const [status, setStatus] = useState('');
  const [storageWarning, setStorageWarning] = useState(() => historyWarning(initial));

  const reload = useCallback((): void => {
    const loaded = loadState();
    if (loaded.ok) {
      setState(loaded.value);
      setStorageWarning(historyWarning(loaded));
    } else {
      setStorageWarning(loaded.reason);
    }
  }, []);

  const handleDelete = (id: string): void => {
    const loaded = loadState();
    if (!loaded.ok) {
      setStorageWarning(loaded.reason);
      return;
    }
    const next = removeScan(loaded.value, id);
    const saved = saveState(next);
    if (!saved.ok) {
      setStorageWarning(saved.reason);
      return;
    }
    setStorageWarning('');
    setState(next);
  };

  const handleClear = (): void => {
    setClearConfirm(false);
    const loaded = loadState();
    if (!loaded.ok) {
      setStorageWarning(loaded.reason);
      return;
    }
    const next = clearScans(loaded.value);
    const saved = saveState(next);
    if (!saved.ok) {
      setStorageWarning(saved.reason);
      return;
    }
    setStorageWarning('');
    setState(next);
  };

  const exportCases = () => {
    const url = URL.createObjectURL(new Blob([exportHistoryJson(state)], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'scamlens-casebook.json';
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setStatus('Redacted Casebook exported.');
  };

  const importCases = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) {
      setStorageWarning('Choose a JSON file under 10 MB.');
      return;
    }
    try {
      const incoming = importHistoryJson(await file.text());
      const current = loadState();
      if (!incoming.ok || !current.ok) {
        setStorageWarning(!incoming.ok ? incoming.reason : !current.ok ? current.reason : '');
        return;
      }
      const scans = new Map(current.value.scans.map((scan) => [scan.id, scan]));
      for (const scan of incoming.value.scans) if (!scans.has(scan.id)) scans.set(scan.id, scan);
      if (scans.size > MAX_SCANS) {
        setStorageWarning('There is not enough Casebook capacity for this import.');
        return;
      }
      const next = { ...current.value, scans: [...scans.values()] };
      const saved = saveState(next);
      if (!saved.ok) { setStorageWarning(saved.reason); return; }
      setState(next);
      setStorageWarning('');
      setStatus('Import complete. Existing cases were preserved.');
    } catch {
      setStorageWarning('Could not read the selected file.');
    }
  };

  const ordered = state.scans.filter((scan) =>
    (!search || scan.inputText.toLowerCase().includes(search.trim().toLowerCase())) &&
    (!verdict || scan.verdict === verdict) &&
    (!category || scan.findings.some((finding) => finding.category === category as Category)) &&
    (!after || scan.createdAt >= new Date(after + 'T00:00:00').getTime()),
  ).sort((a, b) => {
    if (sort === 'risk') {
      const difference = VERDICT_ORDER.indexOf(a.verdict) - VERDICT_ORDER.indexOf(b.verdict);
      if (difference) return difference;
    }
    return sort === 'oldest' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt;
  });

  return (
    <div className="workspace-page">
      <header className="page-heading">
        <h1>Casebook</h1>
        <p>{state.scans.length} saved on this device. Search or reopen a redacted assessment.</p>
      </header>
      <section className="workspace-panel" aria-label="Case controls">
        <div className="control-row">
          <label className="flex-1">Search cases<input className="field" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search redacted text" /></label>
          <label>Risk level<select className="field" value={verdict} onChange={(e) => setVerdict(e.target.value)}>
            <option value="">All levels</option>{VERDICT_ORDER.map((item) => <option key={item} value={item}>{VERDICT_STYLE[item].label}</option>)}
          </select></label>
          <label>Category<select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>{CATEGORIES.map((item) => <option key={item} value={item}>{CATEGORY_LABEL[item]}</option>)}
          </select></label>
          <label>From date<input type="date" className="field" value={after} onChange={(e) => setAfter(e.target.value)} /></label>
          <label>Sort<select className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="risk">Highest risk</option><option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          </select></label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <label className="secondary-button cursor-pointer">Import JSON<input className="sr-only"
            type="file" accept=".json,application/json" onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void importCases(file);
            }} /></label>
          <button type="button" className="secondary-button" onClick={exportCases} disabled={state.scans.length === 0}>Export Casebook</button>
          {state.scans.length > 0 && <button type="button" className="secondary-button ml-auto" onClick={() => setClearConfirm(true)}>Clear all</button>}
        </div>
        {clearConfirm && <div className="confirmation-panel" role="group" aria-label="Confirm clear all" onKeyDown={(e) => {
          if (e.key === 'Escape') setClearConfirm(false);
        }}>
          <p>Delete all saved investigations from this device?</p>
          <button type="button" className="secondary-button" autoFocus onClick={() => setClearConfirm(false)}>Keep cases</button>{' '}
          <button type="button" className="secondary-button" onClick={handleClear}>Delete all cases</button>
        </div>}
        {status && <p className="mt-2" role="status">{status}</p>}
      </section>

      {storageWarning ? (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {storageWarning}
        </p>
      ) : null}

      {!isStorageAvailable() ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300"
        >
          Your browser has storage disabled, so history only lasts for this session.
        </p>
      ) : null}

      {ordered.length === 0 ? (
        <div
          role="status"
          className="mt-6 flex min-h-[16rem] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900"
        >
          <span aria-hidden="true" className="text-4xl">
            🗂️
          </span>
          <p className="mt-3 font-medium text-slate-800 dark:text-slate-100">{state.scans.length ? 'No cases match these filters' : 'No scans saved yet'}</p>
          <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Analyse a message and press <strong>Save to history</strong>. Everything stays on this device.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="primary-button mt-4"
          >
            Go to Analyze
          </button>
        </div>
      ) : (
        <ul className="case-list">
          {ordered.map((scan) => {
            const style = VERDICT_STYLE[scan.verdict as Verdict];
            const preview = scan.inputText.replace(/\s+/g, ' ').slice(0, 140);
            return (
              <li
                key={scan.id}
                className="case-row"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
                  >
                    {style.label}
                  </span>
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {scan.score}
                    <span className="text-xs font-normal text-slate-400">/100</span>
                  </span>
                  <span className="ml-auto text-xs text-slate-500 dark:text-slate-400">
                    {formatTimestamp(scan.createdAt)} · Engine {scan.engineVersion}
                  </span>
                </div>

                <p className="mt-2 font-mono text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {preview}
                  {scan.inputText.length > 140 ? '…' : ''}
                </p>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/investigation', { state: { scanId: scan.id } })}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    Reopen
                  </button>
                  <button type="button" className="secondary-button" onClick={() =>
                    navigate('/investigation', { state: { scanId: scan.id, reanalyze: true } })}>
                    Reanalyze
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(scan.id)}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300 dark:hover:bg-red-950/50"
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        onClick={reload}
        className="mt-6 text-xs font-medium text-indigo-700 hover:underline dark:text-indigo-300"
      >
        Reload history
      </button>
    </div>
  );
}
