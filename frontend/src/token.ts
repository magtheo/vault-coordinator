// Single source of truth for the Vault access token.
//
// Cockpit v0 addendum (trial 11): the Workstreams panel must read the same
// token the app's login writes. Historical deployed bundles have stored the
// token under more than one localStorage key, so this module:
//   - reads the FIRST non-empty token across the known keys (canonical
//     first), so a token written by any deployed writer authenticates;
//   - writes EVERY known key on set, so every reader — current and legacy —
//     sees the same credential;
//   - clears EVERY known key on sign-out/revocation (the contract's cache
//     rule: scope data is cleared when authorization is uncertain).
// The Workstreams responses themselves are never written to storage.

const CANONICAL_KEY = "vault_token";
const LEGACY_KEYS = ["workstreams_token"];
const KNOWN_KEYS = [CANONICAL_KEY, ...LEGACY_KEYS];

export function getToken(): string {
  for (const key of KNOWN_KEYS) {
    const value = localStorage.getItem(key);
    if (value) return value;
  }
  return "";
}

export function setToken(value: string): void {
  for (const key of KNOWN_KEYS) {
    localStorage.setItem(key, value);
  }
}

type Listener = () => void;
const invalidationListeners = new Set<Listener>();

/** Fires once per actual invalidation; views use it to show sign-in. */
export function onTokenInvalidated(cb: Listener): () => void {
  invalidationListeners.add(cb);
  return () => {
    invalidationListeners.delete(cb);
  };
}

export function clearToken(): void {
  for (const key of KNOWN_KEYS) {
    localStorage.removeItem(key);
  }
  for (const cb of invalidationListeners) {
    cb();
  }
}

export function hasToken(): boolean {
  return getToken() !== "";
}
