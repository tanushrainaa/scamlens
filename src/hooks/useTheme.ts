import { useEffect, useSyncExternalStore } from 'react';

export interface Preferences {
  theme: 'light' | 'dark' | 'system';
  motion: 'system' | 'reduced';
  details: boolean;
}

const KEY = 'scamlens:preferences';
const DEFAULTS: Preferences = { theme: 'system', motion: 'system', details: false };
const listeners = new Set<() => void>();
let snapshot = readPreferences();

function readPreferences(): Preferences {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) {
      const legacy = JSON.parse(window.localStorage.getItem('scamlens:v1') ?? '{}')?.settings?.theme;
      return { ...DEFAULTS, theme: legacy === 'light' || legacy === 'dark' ? legacy : 'system' };
    }
    const value = JSON.parse(raw);
    return {
      theme: value.theme === 'dark' || value.theme === 'light' ? value.theme : 'system',
      motion: value.motion === 'reduced' ? 'reduced' : 'system',
      details: value.details === true,
    };
  } catch {
    return DEFAULTS;
  }
}

function notify() { listeners.forEach((listener) => listener()); }

function subscribe(listener: () => void) {
  listeners.add(listener);
  const update = () => { snapshot = readPreferences(); notify(); };
  window.addEventListener('storage', update);
  return () => { listeners.delete(listener); window.removeEventListener('storage', update); };
}

export function updatePreferences(next: Partial<Preferences>): boolean {
  snapshot = { ...snapshot, ...next };
  notify();
  try {
    window.localStorage.setItem(KEY, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}

export function usePreferences() {
  return useSyncExternalStore(subscribe, () => snapshot);
}

export function useTheme() {
  const preferences = usePreferences();
  const query = window.matchMedia('(prefers-color-scheme: dark)');
  const systemDark = useSyncExternalStore(
    (handler) => { query.addEventListener('change', handler); return () => query.removeEventListener('change', handler); },
    () => query.matches,
  );
  const theme = preferences.theme === 'system' ? systemDark ? 'dark' : 'light' : preferences.theme;
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.style.colorScheme = theme;
    root.dataset.motion = preferences.motion;
  }, [theme, preferences.motion]);
  return { theme, toggleTheme: () => updatePreferences({ theme: theme === 'dark' ? 'light' : 'dark' }) };
}
