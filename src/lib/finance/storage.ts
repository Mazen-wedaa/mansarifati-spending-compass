import type { PersistedState } from "./types";

/** Local-only persistence (browser localStorage). No cloud sync, no encryption. */
const KEY = "mansarifati:v1";

export function loadState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedState;
    return parsed.version === 1 ? parsed : null;
  } catch {
    return null;
  }
}

export function saveState(state: PersistedState): boolean {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
