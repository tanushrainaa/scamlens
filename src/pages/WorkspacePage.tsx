import { useState } from 'react';
import { Link } from 'react-router-dom';
import { localMetrics } from '../storage/localMetrics';
import { usePreferences, updatePreferences, type Preferences } from '../hooks/useTheme';
import { loadState } from '../storage/historyStore';
import { VERDICT_STYLE, formatTimestamp } from '../theme';


function Bars({ items, total }: { items: { label: string; count: number }[]; total: number }) {
  return <ul className="metric-bars">{items.map(({ label, count }) => (
    <li key={label}><span>{label}</span><span className="metric-track" aria-hidden="true">
      <span className="metric-fill" style={{ width: `${total ? count / total * 100 : 0}%` }} /></span><strong>{count}</strong></li>
  ))}</ul>;
}

export default function WorkspacePage({ page }: { page: 'overview' | 'analytics' | 'settings' }) {
  const prefs = usePreferences();
  const [days, setDays] = useState(0);
  const [status, setStatus] = useState('');
  const loaded = loadState();
  const all = loaded.ok ? loaded.value.scans : [];
  const scans = days ? all.filter(({ createdAt }) => createdAt >= Date.now() - days * 86_400_000) : all;
  const metrics = localMetrics(scans);
  const write = (change: Partial<Preferences>) => {
    setStatus(updatePreferences(change) ? 'Preference saved on this device.' : 'Browser storage is unavailable. Preference applies for this session.');
  };
  if (page === 'settings') return (
    <div className="workspace-page">
      <header className="page-heading"><h1>Settings</h1><p>Manage your workspace preferences and local data.</p></header>
      <section className="workspace-panel">
        <h2>Appearance and reading</h2>
        <div className="control-row mt-4">
          <label>Theme<select aria-label="Theme" className="field" value={prefs.theme} onChange={(e) => write({ theme: e.target.value as Preferences['theme'] })}>
            <option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option>
          </select></label>
          <label>Motion<select aria-label="Motion" className="field" value={prefs.motion} onChange={(e) => write({ motion: e.target.value as Preferences['motion'] })}>
            <option value="system">Follow system</option><option value="reduced">Reduce motion</option>
          </select></label>
          <label>Technical details<select aria-label="Technical details" className="field" value={prefs.details ? 'expanded' : 'collapsed'} onChange={(e) => write({ details: e.target.value === 'expanded' })}>
            <option value="collapsed">Collapsed by default</option><option value="expanded">Expanded by default</option>
          </select></label>
        </div>
        {status && <p className="mt-4" role="status">{status}</p>}
      </section>
      <section className="workspace-panel">
        <h2>Privacy and local data</h2>
        <p className="mt-2">Analysis runs in this browser. URL content stays inert, and the app does not look up destinations.</p>
        <p className="my-3">Saving is manual. Casebook keeps up to 100 reports, and saved and exported reports mask recognized private details. Review the result before sharing.</p>
        <Link to="/history">Manage, import, or export Casebook records →</Link>
      </section>
    </div>
  );
  return (
    <div className="workspace-page">
      <header className="page-heading"><h1>{page === 'overview' ? 'Overview' : 'Local analytics'}</h1>
        <p>{page === 'overview' ? 'Start an investigation or return to your saved assessments.' : 'Statistics from your saved investigations on this device.'}</p>
      </header>
      {!loaded.ok && <p role="alert">{loaded.reason}</p>}
      {page === 'overview' && <section className="workspace-panel mb-4">
        <h2>Start an investigation</h2><p className="my-3">Inspect pasted messages and URLs for risk indicators and review the evidence.</p>
        <Link to="/" className="primary-button">Open scanner →</Link> <Link className="secondary-button ml-2" to="/about">Safety guide</Link>
      </section>}
      {page === 'analytics' && <div className="control-row mb-4"><label>Period<select aria-label="Period" className="field" value={days} onChange={(e) => setDays(Number(e.target.value))}>
        <option value={0}>All time</option><option value={7}>Last 7 days</option><option value={30}>Last 30 days</option><option value={90}>Last 90 days</option>
      </select></label></div>}
      <div className="stats-grid">
        <div className="stat-cell"><strong>{scans.length}</strong><span>Saved investigations</span></div>
        <div className="stat-cell"><strong>{metrics.high}</strong><span>High or critical</span></div>
        <div className="stat-cell"><strong>{metrics.links}</strong><span>Containing URLs</span></div>
      </div>
      {page === 'analytics' ? (
        <div className="panel-stack mt-4">
          {scans.length === 0 ? <div className="workspace-panel"><p>No saved investigations in this period. Save an assessment from the scanner to populate analytics.</p></div> : <>
            <section className="workspace-panel"><h2>Risk distribution</h2><Bars items={metrics.risk} total={scans.length} /></section>
            <section className="workspace-panel"><h2>Evidence by category</h2><p>Count of saved investigations with an active finding in each category.</p><Bars items={metrics.categories} total={scans.length} /></section>
          </>}
        </div>
      ) : (
        <section className="workspace-panel mt-4"><h2>Recent investigations</h2>
          {scans.length === 0 ? <p className="mt-2">No cases saved yet.</p> : <ul className="case-list">
            {[...scans].sort((a, b) => b.createdAt - a.createdAt).slice(0, 4).map((scan) => <li className="case-row" key={scan.id}>
              <Link to="/investigation" state={{ scanId: scan.id }}>{VERDICT_STYLE[scan.verdict].label} · {scan.score}/100</Link>
              <p>{formatTimestamp(scan.createdAt)} · {scan.inputText.slice(0, 100)}</p>
            </li>)}
          </ul>}
          <Link className="mt-3 inline-block" to="/history">Open Casebook →</Link>
        </section>
      )}
    </div>
  );
}
