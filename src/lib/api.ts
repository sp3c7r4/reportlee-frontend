/**
 * The one way this app talks to the Reportlee API.
 *
 * Everything a screen needs is here: the base URL, the envelope, the bearer, and the
 * single refresh attempt after a 401. A component never calls fetch; it calls a
 * function in src/lib, which calls this.
 *
 * Three things this module deliberately does not do: decide who may do anything
 * (the server does), hold React state, or retry more than once. A second retry is
 * how a broken session becomes an infinite loop of requests.
 */

import {
  clearTokens,
  readTokens,
  TOKENS_KEY,
  type TokenPair,
  type TokenStorage,
  writeTokens,
} from "./tokens.ts";

export type ApiSuccess<T> = { ok: true; data: T };
export type ApiFailure = {
  ok: false;
  message: string;
  fieldErrors?: Record<string, string>;
};
export type ApiResult<T> = ApiSuccess<T> | ApiFailure;

export type RequestOptions = {
  /** Overrides the stored access token, for a flow that carries its own. */
  token?: string;
  headers?: Record<string, string>;
};

export type ClientDeps = {
  baseUrl?: string;
  fetch: typeof fetch;
  storage: TokenStorage | null;
  onUnauthorized?: () => void;
  /** @info - The operator console keeps its own session: another key, another refresh route, other public paths. */
  tokensKey?: string;
  refreshPath?: string;
  publicPaths?: string[];
};

export type Client = {
  get<T>(path: string, options?: RequestOptions): Promise<ApiResult<T>>;
  post<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>>;
  put<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>>;
  patch<T>(
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<ApiResult<T>>;
  del<T>(path: string, options?: RequestOptions): Promise<ApiResult<T>>;
  /** Called when the session is gone, so the app can send the person to sign in. */
  setUnauthorizedHandler(handler: () => void): void;
};

const DEFAULT_BASE = "http://localhost:5000/api/v1";

/** Reads at build time, so a deployed frontend points at its own API. */
const ENV_BASE = process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_BASE;

/** The four calls that must not carry a bearer, because there is no session yet. */
const PUBLIC_PATHS = [
  "/auth/login",
  "/auth/signup",
  "/auth/refresh",
  "/auth/forgot-password",
];

export const UNREACHABLE =
  "We could not reach the server. Check your connection and try again.";
export const GENERIC_FAILURE = "Something went wrong. Please try again.";

type Envelope = {
  message?: string;
  error?: { message?: string } | Record<string, string>;
  data?: unknown;
};

/** A field map and a message failure are both `error`, and both reach a screen. */
function toFailure(payload: Envelope | null): ApiFailure {
  const error = payload?.error;

  if (error && typeof error === "object") {
    const entries = Object.entries(error).filter(
      (entry): entry is [string, string] =>
        typeof entry[1] === "string" && entry[0] !== "message",
    );
    const message =
      typeof error.message === "string"
        ? error.message
        : (entries[0]?.[1] ?? "");
    if (message) {
      return entries.length
        ? { ok: false, message, fieldErrors: Object.fromEntries(entries) }
        : { ok: false, message };
    }
  }

  if (typeof payload?.message === "string" && payload.message) {
    return { ok: false, message: payload.message };
  }

  return { ok: false, message: GENERIC_FAILURE };
}

export function createClient(deps: ClientDeps): Client {
  const base = (deps.baseUrl ?? ENV_BASE).replace(/\/+$/, "");
  let unauthorized = deps.onUnauthorized;
  const tokensKey = deps.tokensKey ?? TOKENS_KEY;
  const refreshPath = deps.refreshPath ?? "/auth/refresh";
  const publicPaths = deps.publicPaths ?? PUBLIC_PATHS;
  /* One refresh at a time: a rotating token means the second concurrent refresh
   * would be rejected, signing out a session that was still healthy. */
  let inFlightRefresh: Promise<boolean> | null = null;

  function isPublic(path: string): boolean {
    return publicPaths.some((publicPath) => path.startsWith(publicPath));
  }

  async function refresh(): Promise<boolean> {
    const pair = readTokens(deps.storage, tokensKey);
    if (!pair) return false;

    try {
      const response = await deps.fetch(`${base}${refreshPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: pair.refreshToken }),
      });
      if (!response.ok) return false;
      const payload = (await response
        .json()
        .catch(() => null)) as Envelope | null;
      const data = payload?.data as TokenPair | undefined;
      if (!data?.accessToken || !data.refreshToken) return false;
      return writeTokens(
        deps.storage,
        {
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        },
        tokensKey,
      );
    } catch {
      return false;
    }
  }

  async function refreshOnce(): Promise<boolean> {
    inFlightRefresh ??= refresh().finally(() => {
      inFlightRefresh = null;
    });
    return inFlightRefresh;
  }

  async function send<T>(
    method: string,
    path: string,
    body: unknown,
    options: RequestOptions,
    retried = false,
  ): Promise<ApiResult<T>> {
    const bearer =
      options.token ??
      (isPublic(path)
        ? undefined
        : readTokens(deps.storage, tokensKey)?.accessToken);

    let response: Response;
    try {
      response = await deps.fetch(`${base}${path}`, {
        method,
        headers: {
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
          ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
          ...options.headers,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      return { ok: false, message: UNREACHABLE };
    }

    /* A 401 on a call the store did not authorise is just a failed call: a wrong
     * password, an expired verification code. Refreshing would not help, and
     * clearing would sign out a person who was already signed in. */
    const authorisedByStore = !options.token && !isPublic(path);

    if (response.status === 401 && authorisedByStore) {
      if (!retried && (await refreshOnce())) {
        return send<T>(method, path, body, options, true);
      }
      /* A retry that also 401s means the new token is dead too: give up here rather
       * than loop, and let the app ask the person to sign in again. */
      clearTokens(deps.storage, tokensKey);
      unauthorized?.();
    }

    const payload = (await response
      .json()
      .catch(() => null)) as Envelope | null;

    if (response.ok) {
      return { ok: true, data: (payload?.data ?? null) as T };
    }
    return toFailure(payload);
  }

  return {
    get: (path, options = {}) => send("GET", path, undefined, options),
    post: (path, body, options = {}) => send("POST", path, body, options),
    put: (path, body, options = {}) => send("PUT", path, body, options),
    patch: (path, body, options = {}) => send("PATCH", path, body, options),
    del: (path, options = {}) => send("DELETE", path, undefined, options),
    setUnauthorizedHandler: (handler) => {
      unauthorized = handler;
    },
  };
}

function defaultStorage(): TokenStorage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The app's client. Tests build their own with `createClient`. */
export const api = createClient({
  fetch: ((...args: Parameters<typeof fetch>) =>
    fetch(...args)) as typeof fetch,
  storage: defaultStorage(),
});
