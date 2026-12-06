import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalize, layerToOriginal } from '../src/engine/normalize';
import { analyze } from '../src/engine/analyze';
import { computeCategoryScores, computeScore } from '../src/engine/scoring';
import type { ComboBoost, Finding } from '../src/engine/types';
import { analyzeUrl, getRegistrableDomain } from '../src/engine/url/analyzeUrl';
import { extractUrls } from '../src/engine/url/parseUrls';
import { redactReport } from '../src/storage/report';
import { addScan, emptyState, importHistoryJson, loadState, saveState, STORAGE_KEY } from '../src/storage/historyStore';

const finding = (ruleId: string, weight = 0.3): Finding => ({
  ruleId, weight, category: 'urgency', label: 'Signal', explanation: '', legitimateBehavior: '', matches: [],
});

const boost: ComboBoost = {
  id: 'pair', categories: ['urgency', 'suspicious_link'], weight: 0.3, title: '', explanation: '',
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('score integrity', () => {
  it('combines fractional weights before rounding and counts each rule and boost once', () => {
    expect(computeCategoryScores([finding('a'), finding('b')], []).urgency).toBe(51);
    const inputs = [finding('a', 0.1), finding('a'), finding('invalid', NaN)];
    const scores = computeCategoryScores(inputs, [boost, boost]);
    expect(scores.urgency).toBe(51);
    expect(scores.suspicious_link).toBe(30);
    expect(scores.impersonation).toBe(0);
    expect(computeScore({ findings: inputs, combos: [boost, boost], mitigationReduction: Infinity }).score).toBe(51);
  });

  it('is repeatable for frozen time and id', () => {
    const options = { now: 0, id: 'deterministic' };
    const message = 'Please verify your account at https://example.com/form';
    expect(analyze(message, options)).toEqual(analyze(message, options));
  });
});

describe('URL and contextual evidence', () => {
  it('keeps a warning from an independent URL when a known domain also appears', () => {
    const source = 'https://paypal.com and https://paypal.com.example.org/notice';
    const report = analyze(source);
    expect(report.urls.map((url) => url.trusted)).toEqual([true, false]);
    expect(report.findings.find((item) => item.ruleId === 'suspicious_url')?.mitigated).toBeFalsy();
    expect(report.categoryScores.suspicious_link).toBeGreaterThan(0);
  });

  it('retains structural findings on recognized hosts and handles malformed and private suffixes', () => {
    const bare = 'http://a.b.c.paypal.com/';
    const recognized = analyzeUrl(bare, bare);
    expect(recognized.trusted).toBe(true);
    expect(recognized.checks.map((check) => check.id)).toContain('plain_http');
    expect(recognized.score).toBeGreaterThan(0);
    expect(analyzeUrl('https://example.com:99999', 'https://example.com:99999').trusted).toBe(false);
    expect(analyzeUrl('ftp://example.com', 'ftp://example.com').checks[0]?.id).toBe('unsupported_url');
    expect(getRegistrableDomain('name.example.github.io')).toBe('example.github.io');
    expect(analyzeUrl('https://bit.ly/demo', 'https://bit.ly/demo').verdict).toMatch(/destination is unknown/i);
  });

  it('keeps the raw URL and the query when recovering obfuscated text offsets', () => {
    const input = 'İ: hxxps://example[.]com?account=sample#section';
    const [url] = extractUrls(input);
    expect(url.raw).toBe(input.slice(url.start, url.end));
    expect(url.normalized).toBe('https://example.com?account=sample#section');
  });

  it('retains UTF-16 offsets through supplementary folding and repeat compression', () => {
    const text = 'İ! 𝐎𝐓𝐏 ppppay';
    const { deobfuscated, compressed } = normalize(text);
    const start = deobfuscated.text.indexOf('otp');
    const match = layerToOriginal(deobfuscated, start, start + 3);
    expect(text.slice(match.start, match.end)).toBe('𝐎𝐓𝐏');
    const endStart = compressed.text.indexOf('pay');
    const end = layerToOriginal(compressed, endStart, endStart + 3);
    expect(text.slice(end.start, end.end)).toBe('ppppay');
  });

  it('recognizes scoped credential lists and labeled code announcements', () => {
    const advice = analyze('Staff will never ask for your OTP, PIN or password.');
    expect(advice.findings.find((item) => item.ruleId === 'password_request')?.mitigated).toBe(true);
    const code = analyze('Your OTP for a parcel delivery is 482913. Do not share this OTP.');
    expect(code.findings.find((item) => item.ruleId === 'otp_request')?.mitigated).toBe(true);
    expect(redactReport(code).inputText).not.toContain('482913');
  });

  it('retains an independent credential request after a warning', () => {
    const message = 'DO NOT SHARE THIS OTP. Now send your OTP to finish signing in.';
    const report = analyze(message);
    expect(report.findings.some((item) => item.category === 'credential_theft' && !item.mitigated)).toBe(true);
    expect(analyze('YOUR OTP IS 482913. DO NOT SHARE THIS OTP.').findings.some((item) => item.mitigated)).toBe(true);
  });
});

describe('saved assessments', () => {
  const makeReport = () => analyze(
    'Your OTP is 482913. Send 9876543210 to a@example.org or use https://example.com/private-value?token=query-value.',
    { id: 'saved-assessment', now: 0 },
  );

  it('redacts nested URL and matched evidence without changing the assessment or offsets', () => {
    const analysis = makeReport();
    const report = redactReport(analysis);
    expect(report.score).toBe(analysis.score);
    expect(report.inputText.length).toBe(analysis.inputText.length);
    expect(report.reportVersion).toBe(1);
    const json = JSON.stringify(report);
    for (const privateValue of ['482913', '9876543210', 'a@example.org', 'private-value', 'query-value']) {
      expect(json).not.toContain(privateValue);
    }
    for (const item of report.findings) {
      for (const match of item.matches) expect(match.text).toBe(report.inputText.slice(match.start, match.end));
    }
    expect(redactReport(report)).toEqual(report);
  });

  it('rejects malformed imports and preserves unreadable storage on attempted write', () => {
    const invalid = { ...makeReport(), urls: [null] };
    expect(importHistoryJson(JSON.stringify([invalid])).ok).toBe(false);
    expect(importHistoryJson(JSON.stringify({ version: 99, scans: [] })).ok).toBe(false);
    const original = JSON.stringify({ version: 1, scans: [invalid] });
    localStorage.setItem(STORAGE_KEY, original);
    expect(loadState().recovered).toBe(true);
    expect(saveState(emptyState()).ok).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(original);
  });

  it('migrates readable legacy reports and deduplicates a saved ID', () => {
    const scan = makeReport();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyState(), scans: [scan] }));
    const loaded = loadState();
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.value.scans[0]?.engineVersion).toBe(scan.engineVersion);
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain('query-value');
    expect(addScan(loaded.value, scan).scans).toHaveLength(1);
  });
});

it('records truncation even when the retained input is too short to assess', () => {
  expect(analyze(' '.repeat(10_000) + 'A parcel will arrive tomorrow.')).toMatchObject({
    insufficientInput: true, inputTruncated: true,
  });
});
