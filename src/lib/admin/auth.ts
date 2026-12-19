import { browserStorage, readTokens, writeTokens } from "../tokens.ts";
import { ADMIN_TOKENS_KEY, adminApi, clearAdminSession } from "./client.ts";

export type Operator = { id: string; name: string; email: string };

type Challenge = { challengeToken: string; expiresInSeconds: number };
type Verified = {
  accessToken: string;
  refreshToken: string;
  operator: Operator;
};

export const adminAuth = {
  /** Step one. The answer never says whether the email, password or role was wrong. */
  login: (email: string, password: string) =>
    adminApi.post<Challenge>("/admin/auth/login", { email, password }),

  /** Step two. Stores the operator's own token pair, never the dashboard's. */
  verify: async (challengeToken: string, code: string) => {
    const result = await adminApi.post<Verified>("/admin/auth/verify", {
      challengeToken,
      code,
    });
    if (!result.ok) return result;
    const stored = writeTokens(
      browserStorage(),
      {
        accessToken: result.data.accessToken,
        refreshToken: result.data.refreshToken,
      },
      ADMIN_TOKENS_KEY,
    );
    if (!stored) {
      return {
        ok: false as const,
        message: "This browser blocked storage, so you cannot stay signed in.",
      };
    }
    return result;
  },

  /** The server decides who is an operator. This only asks. */
  me: () => adminApi.get<{ operator: Operator | null }>("/admin/me"),

  logout: async () => {
    const pair = readTokens(browserStorage(), ADMIN_TOKENS_KEY);
    if (pair) {
      await adminApi.post("/admin/auth/logout", {
        refreshToken: pair.refreshToken,
      });
    }
    clearAdminSession();
  },
};
