import type { ScanResult } from './types';

const HISTORY_KEY = 'fishvision_history';
const SETTINGS_KEY = 'fishvision_settings';
const LATEST_SCAN_KEY = 'fishvision_latest_scan';
const MAX_HISTORY_ITEMS = 10;

// Functions for latest scan
export function getLatestScan(): ScanResult | null {
  if (typeof window === 'undefined') return null;
  const item = window.localStorage.getItem(LATEST_SCAN_KEY);
  try {
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error("Failed to parse latest scan from localStorage", error);
    return null;
  }
}

export function setLatestScan(result: ScanResult | null) {
  if (typeof window === 'undefined') return;
  if (result) {
    window.localStorage.setItem(LATEST_SCAN_KEY, JSON.stringify(result));
  } else {
    window.localStorage.removeItem(LATEST_SCAN_KEY);
  }
}

// Functions for history
export function getHistory(): ScanResult[] {
  if (typeof window === 'undefined') return [];
  const item = window.localStorage.getItem(HISTORY_KEY);
  try {
    return item ? JSON.parse(item) : [];
  } catch (error) {
    console.error("Failed to parse history from localStorage", error);
    return [];
  }
}

export function saveScanToHistory(result: ScanResult) {
  if (typeof window === 'undefined') return;
  
  // Special case to clear history if result is null
  if (result === null) {
      window.localStorage.setItem(HISTORY_KEY, JSON.stringify([]));
      return;
  }

  const history = getHistory();
  // Avoid duplicates by filtering out any existing item with the same ID
  const filteredHistory = history.filter(item => item.id !== result.id);
  const newHistory = [result, ...filteredHistory].slice(0, MAX_HISTORY_ITEMS);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(newHistory));
}

// Functions for settings
export interface AppSettings {
  localOnly: boolean;
  font: 'english' | 'devanagari';
}

const defaultSettings: AppSettings = {
  localOnly: false,
  font: 'english',
}

export function getAppSettings(): AppSettings {
  if (typeof window === 'undefined') return defaultSettings;
  const item = window.localStorage.getItem(SETTINGS_KEY);
  try {
    const storedSettings = item ? JSON.parse(item) : {};
    return { ...defaultSettings, ...storedSettings };
  } catch (error) {
    console.error("Failed to parse settings from localStorage", error);
    return defaultSettings;
  }
}

export function setAppSettings(settings: Partial<AppSettings>) {
  if (typeof window === 'undefined') return;
  const currentSettings = getAppSettings();
  const newSettings = { ...currentSettings, ...settings };
  window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));
}
