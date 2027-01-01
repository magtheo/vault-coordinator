/**
 * Per-view UI state that must survive Back (cockpit-v0-design.md,
 * "Back restores filters, selection and scroll"). Persisted in
 * sessionStorage under the view key; collapsed sections, search and
 * filters use it. Scroll is restored by the views' scroll containers
 * via saveScroll/restoreScroll.
 */

const PREFIX = "vc-ui:";

export function loadUi<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    if (raw == null) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as object) } as T;
  } catch {
    return fallback;
  }
}

export function saveUi(key: string, patch: Record<string, unknown>): void {
  try {
    const cur = loadUi<Record<string, unknown>>(key, {});
    sessionStorage.setItem(PREFIX + key, JSON.stringify({ ...cur, ...patch }));
  } catch {
    /* storage unavailable — the app still works, state just resets */
  }
}

/** Collapsed-section registry: "open" means expanded. */
export function sectionOpen(key: string, id: string, fallback = false): boolean {
  const s = loadUi<{ [id: string]: boolean }>(key, {});
  return s[id] ?? fallback;
}

export function setSectionOpen(key: string, id: string, open: boolean): void {
  saveUi(key, { [id]: open });
}

export function saveScroll(key: string): void {
  try {
    sessionStorage.setItem(PREFIX + "scroll:" + key, String(window.scrollY));
  } catch {
    /* ignore */
  }
}

export function restoreScroll(key: string): void {
  try {
    const raw = sessionStorage.getItem(PREFIX + "scroll:" + key);
    if (raw == null) return;
    const y = Number(raw);
    if (!Number.isNaN(y)) window.scrollTo(0, y);
  } catch {
    /* ignore */
  }
}
