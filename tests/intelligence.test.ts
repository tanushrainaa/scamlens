import { describe, expect, it, vi } from 'vitest';
import { analyze } from '../src/engine/analyze';
import { assessmentFor, evidenceFor, extractEntities } from '../src/engine/intelligence';
import { RULE_CATALOG, RULES } from '../src/engine/rules';
import { localMetrics } from '../src/storage/localMetrics';
import { redactReport } from '../src/storage/report';
import { sanitizeScan } from '../src/storage/reportSchema';
import { createAnalysisClient } from '../src/worker/client';
import { CHALLENGE } from './fixtures/challenge';

describe('investigation model', () => {
  it('catalogs every rule without duplicate IDs', () => {
    expect(RULE_CATALOG).toHaveLength(RULES.length);
    expect(new Set(RULE_CATALOG.map(({ id }) => id)).size).toBe(RULES.length);
    expect(RULE_CATALOG.find(({ id }) => id === 'hindi_code_request')?.languages).toEqual(['Hindi']);
  });

  it('preserves Hindi offsets and distinguishes a security notice', () => {
    const risk = analyze(CHALLENGE[0].text);
    const evidence = evidenceFor(risk).find((item) => item.ruleId === 'hindi_code_request');
    expect(evidence?.severity).toBe('high');
    expect(evidence?.ranges.map(({ start, end }) => risk.inputText.slice(start, end))).toContain('सत्यापन कोड भेजें');
    expect(analyze(CHALLENGE[1].text).findings.some((item) => item.ruleId === 'hindi_code_request')).toBe(false);
  });

  it('does not store raw values in entity references or exported evidence', () => {
    const result = analyze('For assistance call 9990001111 or write to caller@example.org. Open https://example.org?ref=case-only.');
    expect(extractEntities(result.inputText).map(({ kind }) => kind)).toEqual(expect.arrayContaining(['email', 'phone', 'domain']));
    const exported = redactReport(result);
    expect(exported.evidenceVersion).toBe(1);
    expect(JSON.stringify(exported)).not.toMatch(/9990001111|caller@example.org|case-only/);
    expect(sanitizeScan(JSON.parse(JSON.stringify(exported)))?.evidence).toEqual(exported.evidence);
  });

  it('reports uncertainty and keeps the score independent from evidence coverage', () => {
    const result = analyze('A tutorial quoted “review your account” and included https://example.org.');
    const summary = assessmentFor(result);
    expect(summary.unknowns).toEqual(expect.arrayContaining([expect.stringMatching(/quoted/i), expect.stringMatching(/reputation/i)]));
    expect(result.score).toBeGreaterThanOrEqual(0);
  });

  it('labels quoted evidence without suppressing an independent request', () => {
    const quoted = analyze('Our class discussed “share your OTP”.');
    expect(evidenceFor(quoted).find((item) => item.ruleId === 'otp_request')?.context).toMatch(/quoted/);
    const mixed = analyze('Our class discussed “share your OTP”. Send your OTP immediately.');
    expect(evidenceFor(mixed).find((item) => item.ruleId === 'otp_request')?.context).toBeUndefined();
    expect(mixed.score).toBeGreaterThanOrEqual(60);
  });

  it('summarizes only the supplied local investigations', () => {
    expect(localMetrics([]).risk.every(({ count }) => count === 0)).toBe(true);
    expect(localMetrics([analyze(CHALLENGE[0].text)]).high).toBe(1);
  });
});

describe('worker client', () => {
  const port = () => ({
    terminate: vi.fn(), postMessage: vi.fn(), onmessage: null, onerror: null, onmessageerror: null,
  });

  it('terminates the older request and ignores its response', () => {
    const ports = [port(), port()];
    let index = 0;
    const client = createAnalysisClient(() => ports[index++]);
    const done = vi.fn();
    const fail = vi.fn();
    client.run('parcel first', done, fail);
    const previous = ports[0].onmessage as unknown as (event: { data: unknown }) => void;
    client.run('parcel second', done, fail);
    expect(ports[0].terminate).toHaveBeenCalledOnce();
    const firstId = ports[0].postMessage.mock.calls[0][0].id;
    previous({ data: { id: firstId, result: analyze('parcel first') } });
    expect(done).not.toHaveBeenCalled();
    const current = ports[1].onmessage as unknown as (event: { data: unknown }) => void;
    const id = ports[1].postMessage.mock.calls[0][0].id;
    current({ data: { id, result: analyze('parcel second') } });
    expect(done).toHaveBeenCalledOnce();
    expect(fail).not.toHaveBeenCalled();
  });

  it('reports initialization failure and cancels an active worker', () => {
    const failed = vi.fn();
    const live = port();
    const client = createAnalysisClient(() => live);
    client.run('parcel notice', vi.fn(), failed);
    client.cancel();
    expect(live.terminate).toHaveBeenCalledOnce();
    createAnalysisClient(() => { throw new Error('unavailable'); }).run('parcel notice', vi.fn(), failed);
    expect(failed).toHaveBeenCalledOnce();
  });
});
