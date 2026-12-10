import type { PersistedState } from "./types";

/** Local-only persistence (browser localStorage). No cloud sync, no encryption. */
const KEY = "mansarifati:v1";

type LegacyState = Omit<PersistedState, "version" | "recipientRules"> & { version: 1 };

export function loadState(): PersistedState | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LegacyState | PersistedState;
    if (parsed.version === 2) return parsed as PersistedState;
    if (parsed.version === 1)
      return { ...parsed, version: 2, recipientRules: [] } as PersistedState;
    return null;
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
