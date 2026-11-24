/**
 * The auth calls, on the real API.
 *
 * Every function here answers the shape the screens were built against:
 * `{ ok: true }` or `{ ok: false, message }`. What changed is where the answer comes
 * from: `src/lib/api.ts`, not a simulator.
 *
 * Two credentials live in this file and they are not the same thing.
 *
 * The *flow* token proves an address for thirty minutes: a sign-up, a code sign-in
 * or a password reset. It belongs to one tab, sits in the flow state, and is never
 * the session.
 *
 * The *session* pair is the access and refresh token, and only a verified code or a
 * password sign-in creates one. A password reset proves the address; it must never
 * leave someone signed in.
 */

import { type ApiResult, api, type Client } from "./api.ts";
import { clearFlow, readFlow, writeFlow } from "./session.ts";
import {
  browserStorage,
  clearTokens,
  readTokens,
  type TokenStorage,
  writeTokens,
} from "./tokens.ts";

export type AuthFlow = "signup" | "reset" | "login";

export type FlowState = {
  flow: AuthFlow;
  email: string;
  requestedAt: number;
  /** Set while a code for this flow is live. Never the session. */
  token?: string;
};

export type FlowStore = {
  read(): FlowState | null;
  write(state: FlowState): void;
  clear(): void;
};

export type AuthFailure = {
  ok: false;
  message: string;
  fieldErrors?: Record<string, string>;
};

export type AuthResult = { ok: true; greeting?: string } | AuthFailure;

export type AuthActionResult<T = void> = ApiResult<T>;

export type SignUpResult =
  | { ok: true; requestedAt?: number; token?: string }
  | AuthFailure;

export type CodeRequest = { requestedAt: number; token?: string };

type SessionTokens = { accessToken?: string; refreshToken?: string };
type SignedUser = { user?: { firstName?: string } };

export type AuthApi = {
  requestSignInCode(email: string): Promise<AuthActionResult<CodeRequest>>;
  verifyCode(code: string): Promise<AuthActionResult<{ session: boolean }>>;
  resendCode(now: number): Promise<AuthActionResult<CodeRequest>>;
  setNewPassword(password: string): Promise<AuthActionResult>;
  signIn(email: string, password: string): Promise<AuthResult>;
  signUp(input: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<SignUpResult>;
  requestPasswordReset(email: string): Promise<SignUpResult>;
  signOut(): Promise<void>;
};

export const MIN_PASSWORD = 8;
export const RESEND_SECONDS = 60;

const MISSING_FLOW = "That code has expired. Request a new one.";

function toFailure(result: {
  message: string;
  fieldErrors?: Record<string, string>;
}) {
  return {
    ok: false as const,
    message: result.message,
    ...(result.fieldErrors ? { fieldErrors: result.fieldErrors } : {}),
  };
}

export function createAuth(deps: {
  client: Client;
  storage: TokenStorage | null;
  flow: FlowStore;
}): AuthApi {
  const { client, storage, flow } = deps;

  /** The one place a sign-in is recorded. A partial pair is not a sign-in. */
  function persist(data: SessionTokens): boolean {
    if (!data.accessToken || !data.refreshToken) return false;
    return writeTokens(storage, {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
    });
  }

  return {
    requestSignInCode: async (email) => {
      const result = await client.post<{ token?: string }>("/auth/login", {
        email,
        loginType: "otp",
      });
      if (!result.ok) return toFailure(result);
      return {
        ok: true,
        data: { requestedAt: Date.now(), token: result.data?.token },
      };
    },

    verifyCode: async (code) => {
      const held = flow.read();
      if (!held?.token) return { ok: false, message: MISSING_FLOW };

      const result = await client.post<SessionTokens & SignedUser>(
        "/auth/verify-email",
        { otp: code },
        { token: held.token },
      );
      if (!result.ok) return toFailure(result);

      /* A sign-in and a sign-up answer with the pair. A reset answers with a single
       * access token, which is good for the reset call and nothing else. */
      if (result.data?.refreshToken) {
        if (!persist(result.data)) {
          return {
            ok: false,
            message: "We could not start your session. Try again.",
          };
        }
        return { ok: true, data: { session: true } };
      }

      const resetToken = result.data?.accessToken;
      if (resetToken) {
        flow.write({ ...held, token: resetToken });
        return { ok: true, data: { session: false } };
      }

      /* Neither a pair nor a reset token. Somebody changed one side of the contract;
       * the screen must not navigate on it. */
      return {
        ok: false,
        message: "We could not verify that code. Try again.",
      };
    },

    resendCode: async (now) => {
      const held = flow.read();
      if (!held?.token) return { ok: false, message: MISSING_FLOW };

      const result = await client.post<void>(
        "/auth/resend-otp",
        {},
        { token: held.token },
      );
      return result.ok
        ? { ok: true, data: { requestedAt: now } }
        : toFailure(result);
    },

    setNewPassword: async (password) => {
      const held = flow.read();
      if (!held?.token) return { ok: false, message: MISSING_FLOW };

      const result = await client.post<void>(
        "/auth/reset-password",
        { password },
        { token: held.token },
      );
      return result.ok ? { ok: true, data: undefined } : toFailure(result);
    },

    signIn: async (email, password) => {
      const result = await client.post<SessionTokens & SignedUser>(
        "/auth/login",
        {
          email,
          password,
          loginType: "password",
        },
      );
      if (!result.ok) return toFailure(result);
      if (!persist(result.data ?? {})) {
        return {
          ok: false,
          message: "We could not start your session. Try again.",
        };
      }
      const firstName = result.data?.user?.firstName;
      return {
        ok: true,
        greeting: firstName ? `Welcome back, ${firstName}.` : undefined,
      };
    },

    signUp: async (input) => {
      const result = await client.post<{ token?: string }>(
        "/auth/signup",
        input,
      );
      if (!result.ok) return toFailure(result);
      return {
        ok: true,
        requestedAt: Date.now(),
        token: result.data?.token,
      };
    },

    requestPasswordReset: async (email) => {
      const result = await client.post<{ accessToken?: string }>(
        "/auth/forgot-password",
        { email },
      );
      if (!result.ok) return toFailure(result);
      return {
        ok: true,
        requestedAt: Date.now(),
        token: result.data?.accessToken,
      };
    },

    signOut: async () => {
      /* Best effort: a device that wants to forget a session must be able to, even
       * with no network. The local clear is what actually signs the person out. */
      await client.post("/auth/logout", {
        refreshToken: readRefreshToken(storage),
      });
      clearTokens(storage);
      flow.clear();
    },
  };
}

function readRefreshToken(storage: TokenStorage | null): string | undefined {
  return readTokens(storage)?.refreshToken;
}

/* The app's instance. The flow store is the one in src/lib/session.ts, so a screen
 * that writes the flow and the call that reads it agree on where it lives. */
export const auth = createAuth({
  client: api,
  storage: browserStorage(),
  flow: { read: readFlow, write: writeFlow, clear: clearFlow },
});

export const requestSignInCode = (email: string) =>
  auth.requestSignInCode(email);
export const verifyCode = (code: string) => auth.verifyCode(code);
export const resendCode = (now: number) => auth.resendCode(now);
export const setNewPassword = (password: string) =>
  auth.setNewPassword(password);
export const signIn = (email: string, password: string) =>
  auth.signIn(email, password);
export const signUp = (input: Parameters<AuthApi["signUp"]>[0]) =>
  auth.signUp(input);
export const requestPasswordReset = (email: string) =>
  auth.requestPasswordReset(email);
export const signOut = () => auth.signOut();
