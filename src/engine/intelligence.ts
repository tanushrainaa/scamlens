import type { AnalysisResult, Category, Finding } from './types';

export const EVIDENCE_VERSION = 1;
export type Severity = 'low' | 'medium' | 'high';
export type EntityKind = 'domain' | 'email' | 'phone' | 'payment reference' | 'amount' | 'time' | 'organization' | 'requested action';
export interface SourceRange { start: number; end: number }
export interface Entity extends SourceRange { id: string; kind: EntityKind }
export interface Evidence {
  id: string;
  ruleId: string;
  category: Category;
  title: string;
  explanation: string;
  severity: Severity;
  source: 'text' | 'url';
  ranges: SourceRange[];
  entityIds: string[];
  weight: number;
  mitigated: boolean;
  context?: string;
  limitation: string;
  engineVersion: string;
}

const patterns: ReadonlyArray<readonly [EntityKind, RegExp]> = [
  ['email', /(?<![\w.%+-])[\w.%+-]{1,64}@[\w.-]{1,253}\.[a-z]{2,63}/gi],
  ['payment reference', /(?<![\w.-])[\w.-]{1,64}@[a-z]{2,64}\b/gi],
  ['domain', /(?<![\p{L}\d-])[\p{L}\d-]{1,63}(?:\.[\p{L}\d-]{1,63}){1,8}/gu],
  ['phone', /(?<!\d)(?:\+\d{1,3}[ -]?)?\d{3}[ -]?\d{3}[ -]?\d{4}(?!\d)/g],
  ['amount', /(?:₹|\$|\b(?:inr|rs\.?|usd)\s*)\s*\d[\d,.]*/gi],
  ['time', /\b(?:today|tomorrow|within \d+ (?:minutes?|hours?|days?))\b/gi],
  ['organization', /\b(?:SBI|HDFC|ICICI|RBI|PayPal|Amazon|India Post)\b/gi],
  ['requested action', /\b(?:share|verify|submit|install|send|approve|call)\b/gi],
];

export function extractEntities(input: string): Entity[] {
  const entities: Entity[] = [];
  for (const [kind, regex] of patterns) {
    for (const match of input.matchAll(regex)) {
      const start = match.index;
      const end = start + match[0].length;
      if (entities.some((item) => item.start <= start && item.end >= end)) continue;
      entities.push({ id: `${kind}-${start}`, kind, start, end });
      if (entities.length >= 48) return entities.sort((a, b) => a.start - b.start);
    }
  }
  return entities.sort((a, b) => a.start - b.start);
}

export function severityFor(weight: number): Severity {
  return weight >= .55 ? 'high' : weight >= .3 ? 'medium' : 'low';
}

/** Project persisted or live findings into evidence without retaining a second raw copy. */
export function evidenceFor(result: AnalysisResult, entities = extractEntities(result.inputText)): Evidence[] {
  const quotations = Array.from(result.inputText.matchAll(/“[^”\n]{1,300}”|"[^"\n]{1,300}"/g),
    (match) => ({ start: match.index + 1, end: match.index + match[0].length - 1 }));
  return result.findings.map((finding: Finding) => {
    const ranges = finding.matches.map(({ start, end }) => ({ start, end }));
    const url = finding.ruleId === 'unknown_url' || finding.ruleId === 'suspicious_url';
    return {
      id: finding.ruleId, ruleId: finding.ruleId, category: finding.category, title: finding.label,
      explanation: finding.explanation, severity: severityFor(finding.weight), source: url ? 'url' : 'text',
      ranges, entityIds: entities.filter((entity) => ranges.some((range) =>
        range.start < entity.end && entity.start < range.end)).map((entity) => entity.id),
      weight: finding.mitigated ? 0 : finding.weight, mitigated: !!finding.mitigated,
      context: finding.mitigationReason ?? (ranges.length && ranges.every((range) =>
        quotations.some((quote) => range.start >= quote.start && range.end <= quote.end))
        ? 'The detected text is quoted. Check whether the message reports or repeats the request.'
        : undefined),
      limitation: url ? 'Structural evidence only. Destination reputation is unknown.' : 'A pattern match cannot establish sender identity or intent.',
      engineVersion: result.engineVersion,
    };
  });
}

export function assessmentFor(result: AnalysisResult) {
  const active = result.findings.filter((finding) => !finding.mitigated);
  const unknowns = ['Sender identity and intent are unverified.'];
  if (result.urls.length) unknowns.push('Link destinations and live reputation were not checked.');
  if (result.inputTruncated) unknowns.push('Only the retained part of the input was analysed.');
  if (/[“”"]/.test(result.inputText)) unknowns.push('Quoted text may describe a request made by someone else.');
  if (/[\u0900-\u097f]/.test(result.inputText)) unknowns.push('Hindi coverage is limited to selected phrases.');
  return { active: active.length, mitigated: result.findings.length - active.length,
    categories: new Set(active.map((finding) => finding.category)).size,
    verdict: result.insufficientInput ? 'Insufficient information' : {
      low: 'Few risk indicators detected', medium: 'Review recommended',
      high: 'High-risk indicators detected', critical: 'Critical risk indicators detected',
    }[result.verdict], unknowns };
}
