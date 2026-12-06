import { z } from 'zod';
import { CATEGORIES, type AnalysisResult } from '../engine/types';
import { MAX_INPUT_LENGTH } from '../engine/normalize';
import { verdictFor } from '../engine/scoring';
import { redactReport, type SavedReport } from './report';

const category = z.enum(CATEGORIES);
const text = z.string().max(MAX_INPUT_LENGTH * 2);
const index = z.number().int().nonnegative().max(MAX_INPUT_LENGTH);
const unit = z.number().min(0).max(1);
const score = z.number().min(0).max(100);
const span = { start: index, end: index };
const finding = z.object({
  ruleId: text, category, label: text, weight: unit, explanation: text, legitimateBehavior: text,
  mitigated: z.boolean().optional(), mitigationReason: text.optional(), advice: text.optional(),
  matches: z.array(z.object({ ...span, text })).max(100),
});
const url = z.object({
  raw: text, normalized: text, host: text, registrableDomain: text,
  protocol: z.enum(['http:', 'https:']).optional(), internationalized: z.boolean().optional(),
  shortened: z.boolean().optional(), trusted: z.boolean(), suspicious: z.boolean(), score: unit, verdict: text,
  lookalikeOf: z.array(text).max(100).optional(),
  checks: z.array(z.object({ id: text, label: text, detail: text, severity: z.enum(['info', 'low', 'medium', 'high']) })).max(100),
});
const verdict = z.enum(['low', 'medium', 'high', 'critical']);
const schema = z.object({
  id: z.string().regex(/^[\w-]{1,128}$/),
  createdAt: z.number().min(-8.64e15).max(8.64e15),
  inputText: z.string().max(MAX_INPUT_LENGTH), inputTruncated: z.boolean().optional(), inputType: z.enum(['message', 'url']),
  verdict: verdict.or(text.transform(() => undefined)),
  score, categoryScores: z.record(category, score), engineVersion: text,
  insufficientInput: z.boolean(),
  reportVersion: z.literal(1).optional(),
  findings: z.array(finding).max(250),
  urls: z.array(url).max(MAX_INPUT_LENGTH),
  actions: z.array(text).max(250), tricks: z.array(text).max(250),
  highlights: z.array(z.object({ ...span, category, ruleId: text })).max(MAX_INPUT_LENGTH),
  combos: z.array(z.object({ id: text, categories: z.array(category).max(9), title: text, explanation: text, weight: unit })).max(100),
  mitigations: z.array(z.object({ id: text, category: category.optional(), title: text, explanation: text, reduction: unit })).max(250),
  scoreTerms: z.array(z.object({
    source: text, kind: z.enum(['finding', 'combination', 'mitigation', 'baseline']),
    weight: z.number().min(-1).max(1), note: text,
  })).max(500),
});

export function sanitizeScan(raw: unknown): SavedReport | null {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return null;
  const scan = parsed.data;
  const validRange = ({ start, end }: { start: number; end: number }): boolean =>
    start < end && end <= scan.inputText.length;
  if (!scan.highlights.every(validRange) || !scan.findings.every((item) => item.matches.every(validRange))) {
    return null;
  }
  const report: AnalysisResult = { ...scan, verdict: scan.verdict ?? verdictFor(scan.score) };
  return redactReport(report);
}
