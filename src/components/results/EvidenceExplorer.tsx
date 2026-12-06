import { useState } from 'react';
import { evidenceFor, extractEntities } from '../../engine/intelligence';
import { CATEGORIES, CATEGORY_LABEL, type AnalysisResult } from '../../engine/types';
import { ExplanationCards } from './ExplanationCards';

export function EvidenceExplorer({ result }: { result: AnalysisResult }) {
  const [category, setCategory] = useState('');
  const [severity, setSeverity] = useState('');
  const [selection, setSelection] = useState('');
  const entities = extractEntities(result.inputText);
  const items = evidenceFor(result, entities).filter((item) =>
    (!category || item.category === category) && (!severity || item.severity === severity));
  const selected = items.find((item) => item.id === selection);
  return <>
    <div className="control-row">
      <label>Evidence category<select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
        <option value="">All categories</option>
        {CATEGORIES.filter((item) => result.findings.some((finding) => finding.category === item)).map((item) => <option key={item} value={item}>{CATEGORY_LABEL[item]}</option>)}
      </select></label>
      <label>Evidence severity<select className="field" value={severity} onChange={(e) => setSeverity(e.target.value)}>
        <option value="">All levels</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option>
      </select></label>
    </div>
    {items.length === 0 && result.findings.length > 0 && <p className="studio-note" role="status">No evidence matches these filters.</p>}
    {items.length > 0 && <ul className="evidence-list">
      {items.map((item) => <li key={item.id}>
        <button type="button" aria-pressed={selection === item.id} onClick={() => setSelection(item.id)}>{item.title}</button>
        <span className="evidence-label">{CATEGORY_LABEL[item.category]} · {item.severity} severity · {item.source} · {item.mitigated ? 'Mitigated' : 'Contributes to risk'}</span>
      </li>)}
    </ul>}
    {selected && <div className="case-row mt-3" role="region" aria-label="Selected evidence">
      <p className="font-semibold">Source excerpts</p>
      {selected.ranges.length ? <ul className="space-y-1">
        {selected.ranges.map(({ start, end }) => <li key={`${start}-${end}`}><mark>{result.inputText.slice(start, end)}</mark><span className="evidence-label">Characters {start + 1}–{end}</span></li>)}
      </ul> : <p>No precise source range is available for this signal.</p>}
      {selected.entityIds.length > 0 && <p className="studio-note">Related references: {Array.from(new Set(entities.filter(({ id }) => selected.entityIds.includes(id)).map(({ kind }) => kind))).join(', ')}. Identity is unverified.</p>}
      {selected.context && <p className="studio-note">{selected.context}</p>}
      <p className="studio-note">{selected.limitation}</p>
    </div>}
    <div className="mt-3">
      <ExplanationCards findings={result.findings.filter((finding) => items.some((item) => item.ruleId === finding.ruleId))} />
    </div>
  </>;
}
