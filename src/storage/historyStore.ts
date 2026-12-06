/**
 * localStorage-backed history, with an in-memory fallback.
 *
 * Every read and write is wrapped in try/catch: private browsing, disabled
 * storage or a full quota must degrade to a friendly message rather than break
 * the app. Corrupted JSON is recovered by rebuilding from whatever valid
 * entries remain.
 */

import type { AnalysisResult } from '../engine/types';
import { redactReport } from './report';
import { sanitizeScan } from './reportSchema';
export { sanitizeScan } from './reportSchema';

export const STORAGE_KEY = 'scamlens:v1';
export const CURRENT_VERSION = 1;
export const MAX_SCANS = 100;

export type ThemeMode = 'light' | 'dark';

export interface Settings {
  autoSave: boolean;
  maskPersonalData: boolean;
  theme: ThemeMode;
}

export const DEFAULT_SETTINGS: Settings = {
  autoSave: false,
  maskPersonalData: true,
  theme: 'light',
};

export interface HistoryState {
  version: 1;
  settings: Settings;
  scans: AnalysisResult[];
}

export type StorageFailure = { ok: false; reason: string };
export type StorageSuccess<T> = { ok: true; value: T };
export type StorageResult<T> = StorageSuccess<T> | StorageFailure;

/** Kept when localStorage is unavailable, so history survives the session. */
let memoryState: HistoryState = emptyState();
let sessionOnly = false;

/** True when localStorage can actually be used. */
export function isStorageAvailable(): boolean {
  try {
    const probe = '__scamlens_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function emptyState(): HistoryState {
  return { version: CURRENT_VERSION, settings: { ...DEFAULT_SETTINGS }, scans: [] };
}

function isSettings(value: unknown): value is Settings {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.autoSave === 'boolean' &&
    typeof candidate.maskPersonalData === 'boolean' &&
    (candidate.theme === 'light' || candidate.theme === 'dark')
  );
}

/** Recover valid records for display without modifying the original storage. */
export function migrate(raw: unknown): HistoryState {
  if (!isHistoryEnvelope(raw)) return emptyState();
  const state = emptyState();
  if (isSettings(raw.settings)) state.settings.theme = raw.settings.theme;
  for (const scan of raw.scans.slice(0, MAX_SCANS)) {
    const clean = sanitizeScan(scan);
    if (clean) state.scans.push(clean);
  }
  return state;
}

function isHistoryEnvelope(raw: unknown): raw is { settings?: unknown; scans: unknown[]; version: 1 } {
  return typeof raw === 'object' && raw !== null && 'version' in raw && raw.version === CURRENT_VERSION &&
    'scans' in raw && Array.isArray(raw.scans);
}

/** Load history, recovering gracefully from corrupted JSON. */
export function loadState(): StorageResult<HistoryState> & { recovered: boolean; warning?: string } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      if (!sessionOnly) memoryState = emptyState();
      return { ok: true, value: memoryState, recovered: false };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: true, value: memoryState, recovered: true };
    }
    if (!isHistoryEnvelope(parsed)) {
      return { ok: false, reason: 'The stored history format is unsupported.', recovered: false };
    }
    const value = migrate(parsed);
    const unique = new Map<string, AnalysisResult>();
    for (const scan of value.scans) {
      if (!unique.has(scan.id)) unique.set(scan.id, scan);
    }
    value.scans = [...unique.values()];
    const recovered = value.scans.length !== parsed.scans.length;
    if (!recovered) {
      memoryState = value;
      sessionOnly = false;
      if (parsed.scans.some((scan) => typeof scan === 'object' && scan !== null && !('reportVersion' in scan))) {
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
        } catch {
          return { ok: true, value, recovered: false, warning: 'Legacy history was masked for display. Browser storage prevented replacing the original records.' };
        }
      }
    }
    return { ok: true, value, recovered };
  } catch {
    return { ok: true, value: memoryState, recovered: false };
  }
}

/** Serialize the redacted state and preserve unreadable history on disk. */
export function saveState(state: HistoryState): StorageResult<void> {
  const clean = { ...state, scans: state.scans.map(redactReport) };
  const loaded = loadState();
  if (!loaded.ok) return loaded;
  if (loaded.recovered) return { ok: false, reason: 'History contains unreadable records. Changes were not saved.' };

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
    memoryState = clean;
    sessionOnly = false;
    return { ok: true, value: undefined };
  } catch (error) {
    const quotaExceeded = typeof error === 'object' && error !== null &&
      (('name' in error && error.name === 'QuotaExceededError') ||
       ('message' in error && error.message === 'QuotaExceededError'));
    if (!quotaExceeded && !isStorageAvailable()) {
      memoryState = clean;
      sessionOnly = true;
      return { ok: false, reason: 'Browser storage is unavailable. Changes are temporary.' };
    }
    const name = quotaExceeded ? 'QuotaExceededError' : 'storage write failed';
    return { ok: false, reason: `Could not write history (${name}). Existing history was preserved.` };
  }
}

/**
 * Clear the in-memory fallback. Used by tests between cases; the app never
 * calls this.
 */
export function resetMemoryState(): void {
  memoryState = emptyState();
  sessionOnly = false;
}

/** Append a scan, dropping the oldest when the cap is exceeded. */
export function addScan(state: HistoryState, scan: AnalysisResult): HistoryState {
  const next: AnalysisResult[] = [scan, ...state.scans.filter((entry) => entry.id !== scan.id)];
  if (next.length > MAX_SCANS) next.length = MAX_SCANS;
  return { ...state, scans: next };
}

export function removeScan(state: HistoryState, id: string): HistoryState {
  return { ...state, scans: state.scans.filter((s) => s.id !== id) };
}

export function clearScans(state: HistoryState): HistoryState {
  return { ...state, scans: [] };
}

/** Serialise history for download. */
export function exportHistoryJson(state: HistoryState): string {
  return JSON.stringify({ ...state, scans: state.scans.map(redactReport) }, null, 2);
}

/**
 * Parse an imported history file.
 *
 * Accepts either a full state object or a bare array of scans.
 */
export function importHistoryJson(text: string): StorageResult<HistoryState> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'The file is not valid JSON.' };
  }

  const candidate = Array.isArray(parsed)
    ? { version: CURRENT_VERSION, settings: DEFAULT_SETTINGS, scans: parsed }
    : parsed;
  if (!isHistoryEnvelope(candidate) || candidate.scans.length > MAX_SCANS) {
    return { ok: false, reason: 'Unsupported history format or too many records.' };
  }
  const validated = migrate(candidate);
  if (validated.scans.length !== candidate.scans.length ||
      new Set(validated.scans.map((scan) => scan.id)).size !== validated.scans.length) {
    return { ok: false, reason: 'The file contains invalid or duplicate assessments.' };
  }
  return { ok: true, value: validated };
}
