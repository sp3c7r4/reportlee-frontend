/**
 * The access and refresh tokens of the signed-in person.
 *
 * @info - localStorage, so a reload and a second tab keep the session. The cost, stated
 * once: any script that runs in this origin can read these values, so a script injection
 * is a stolen session. The app refuses to render untrusted HTML (report text is
 * sanitized by the API and nothing uses dangerouslySetInnerHTML), which is the
 * mitigation, not a licence to add one. Never logged, never in a URL or a cookie. A
 * partial pair counts as no session. Memory is the fallback when storage is blocked or
 * absent (the server, a test), where a reload signs the person out as before.
 */

export const TOKENS_KEY = "reportlee.auth.tokens";

type Pair = { accessToken: string; refreshToken: string };

let memory: Pair | null = null;

function storage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    /* Access can throw on its own when storage is blocked. */
    return null;
  }
}

function read(): Pair | null {
  const store = storage();
  if (!store) return memory;
  try {
    const raw = store.getItem(TOKENS_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<Pair>;
    if (!value.accessToken || !value.refreshToken) return null;
    return { accessToken: value.accessToken, refreshToken: value.refreshToken };
  } catch {
    return null;
  }
}

export function setTokens(tokens: Pair): void {
  memory = { ...tokens };
  const store = storage();
  if (!store) return;
  try {
    store.setItem(TOKENS_KEY, JSON.stringify(memory));
  } catch {
    /* A full storage must not fail a sign-in; memory still holds the session. */
  }
}

export function getAccessToken(): string | null {
  return read()?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return read()?.refreshToken ?? null;
}

export function hasTokens(): boolean {
  return read() !== null;
}

export function clearTokens(): void {
  memory = null;
  const store = storage();
  if (!store) return;
  try {
    store.removeItem(TOKENS_KEY);
  } catch {
    /* See above. */
  }
}
