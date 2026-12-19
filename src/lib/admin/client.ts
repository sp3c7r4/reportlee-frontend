/* @info - The operator console's own API client (platform-admin-console D5): its own token key, its own
 * refresh route, so signing out of the dashboard never signs out an operator and the reverse. */
import { type ApiResult, createClient } from "../api.ts";
import { browserStorage, clearTokens, readTokens } from "../tokens.ts";

export const ADMIN_TOKENS_KEY = "reportlee.admin.tokens";

export const adminApi = createClient({
  fetch: ((...args: Parameters<typeof fetch>) =>
    fetch(...args)) as typeof fetch,
  storage: browserStorage(),
  tokensKey: ADMIN_TOKENS_KEY,
  refreshPath: "/admin/auth/refresh",
  publicPaths: ["/admin/auth/"],
});

export type AdminResult<T> = ApiResult<T>;

export const hasAdminSession = () =>
  readTokens(browserStorage(), ADMIN_TOKENS_KEY) !== null;

export const clearAdminSession = () =>
  clearTokens(browserStorage(), ADMIN_TOKENS_KEY);
