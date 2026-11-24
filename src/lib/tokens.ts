/**
 * Where the access and refresh tokens live.
 *
 * localStorage, so a reload and a second tab keep the session without a route
 * handler or a cookie decision. That choice has a cost worth stating once: any
 * script that runs in this origin can read these values, so a script injection is
 * a stolen session. The app already refuses to render untrusted HTML (report text
 * is sanitized by the API, and nothing here uses dangerouslySetInnerHTML), which is
 * the mitigation, not a licence to add one.
 *
 * A partial pair is treated as no session. Half a credential would fail later, in
 * the middle of a screen, with a stranger's error message.
 */

export const TOKENS_KEY = "reportlee.auth.tokens";

export type TokenPair = { accessToken: string; refreshToken: string };

/** The three storage methods used here, so a test can pass a plain object. */
export type TokenStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** localStorage, or null on the server and in a browser that blocks it. */
export function browserStorage(): TokenStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    /* Access can throw on its own when storage is blocked. */
    return null;
  }
}

function asPair(value: unknown): TokenPair | null {
  if (!value || typeof value !== "object") return null;
  const { accessToken, refreshToken } = value as Record<string, unknown>;
  if (typeof accessToken !== "string" || typeof refreshToken !== "string") {
    return null;
  }
  if (!accessToken || !refreshToken) return null;
  return { accessToken, refreshToken };
}

export function readTokens(
  storage: TokenStorage | null = browserStorage(),
): TokenPair | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(TOKENS_KEY);
    if (!raw) return null;
    return asPair(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** Answers false when the write did not happen, so a caller can report it. */
export function writeTokens(
  storage: TokenStorage | null,
  pair: TokenPair,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(TOKENS_KEY, JSON.stringify(pair));
    return true;
  } catch {
    /* A full or blocked storage must not throw inside a sign-in. */
    return false;
  }
}

export function clearTokens(
  storage: TokenStorage | null = browserStorage(),
): void {
  if (!storage) return;
  try {
    storage.removeItem(TOKENS_KEY);
  } catch {
    /* See above. */
  }
}

/** The frame's "is anyone signed in" question. Not access control. */
export function hasSession(
  storage: TokenStorage | null = browserStorage(),
): boolean {
  return readTokens(storage) !== null;
}
