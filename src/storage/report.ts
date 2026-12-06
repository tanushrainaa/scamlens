import { EVIDENCE_VERSION, evidenceFor, extractEntities, type Evidence, type Entity } from '../engine/intelligence';
import type { AnalysisResult } from '../engine/types';
import { maskPersonalData, MASK_CHAR } from './mask';

export interface SavedReport extends AnalysisResult {
  reportVersion: 1;
  redacted: true;
  evidenceVersion: typeof EVIDENCE_VERSION;
  evidence: Evidence[];
  entities: Entity[];
}

/** Keep just the host from URL fields. The input keeps its original offsets. */
export function redactReport(result: AnalysisResult): SavedReport {
  const inputText = maskPersonalData(result.inputText);
  const mask = maskPersonalData;
  const clean = {
    id: result.id,
    createdAt: result.createdAt,
    inputText,
    inputTruncated: result.inputTruncated,
    inputType: result.inputType,
    score: result.score,
    verdict: result.verdict,
    reportVersion: 1 as const,
    redacted: true as const,
    engineVersion: result.engineVersion,
    insufficientInput: result.insufficientInput,
    categoryScores: { ...result.categoryScores },
    highlights: result.highlights.map(({ start, end, category, ruleId }) => ({ start, end, category, ruleId })),
    actions: result.actions.map(mask),
    tricks: result.tricks.map(mask),
    findings: result.findings.map((finding) => ({
      ruleId: finding.ruleId,
      category: finding.category,
      weight: finding.weight,
      label: mask(finding.label),
      explanation: mask(finding.explanation),
      legitimateBehavior: mask(finding.legitimateBehavior),
      advice: finding.advice === undefined ? undefined : mask(finding.advice),
      mitigated: finding.mitigated,
      mitigationReason: finding.mitigationReason === undefined ? undefined : mask(finding.mitigationReason),
      matches: finding.matches.map(({ start, end }) => ({ start, end, text: inputText.slice(start, end) })),
    })),
    urls: result.urls.map((url) => ({
      raw: MASK_CHAR.repeat(url.raw.length),
      normalized: mask(url.host),
      host: mask(url.host),
      registrableDomain: mask(url.registrableDomain),
      protocol: url.protocol, internationalized: url.internationalized, shortened: url.shortened,
      trusted: url.trusted,
      suspicious: url.suspicious,
      score: url.score,
      verdict: mask(url.verdict),
      lookalikeOf: url.lookalikeOf?.map(mask),
      checks: url.checks.map(({ id, label, severity, detail }) => ({
        id, label: mask(label), severity, detail: mask(detail),
      })),
    })),
    combos: result.combos.map(({ id, categories, weight, title, explanation }) => ({
      id, categories: [...categories], weight, title: mask(title), explanation: mask(explanation),
    })),
    mitigations: result.mitigations.map(({ id, category, reduction, title, explanation }) => ({
      id, category, reduction, title: mask(title), explanation: mask(explanation),
    })),
    scoreTerms: result.scoreTerms.map(({ source, kind, weight, note }) => ({ source, kind, weight, note: mask(note) })),
  };
  const entities = extractEntities(clean.inputText);
  return { ...clean, evidenceVersion: EVIDENCE_VERSION, entities, evidence: evidenceFor(clean, entities) };
}
