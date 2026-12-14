import { api } from "./api.ts";
import type { TokenStorage } from "./tokens.ts";

/**
 * The invitation link, `/invite/<token>`, from the email.
 *
 * `POST /invitations/preview` and `POST /invitations/accept` need a signed-in caller and
 * take the token in the body. The server matches the token to the caller's email, so a
 * stolen link does nothing for anyone else.
 */

export type InvitationPreview = {
  workspaceName: string;
  role: "staff" | "head" | "admin";
  spaceName: string | null;
  email: string;
};

export type InvitationAccepted = {
  membership: { id: string; workspaceId: string };
  workspace: { id: string; name: string };
};

/** `POST /invitations/lookup`: no sign-in needed, the token is the credential. */
export type InvitationLookup = InvitationPreview & { accountExists: boolean };

export const createInvitations = (client: typeof api) => ({
  lookup: (token: string) =>
    client.post<InvitationLookup>("/invitations/lookup", { token }),
  preview: (token: string) =>
    client.post<InvitationPreview>("/invitations/preview", { token }),
  accept: (token: string) =>
    client.post<InvitationAccepted>("/invitations/accept", { token }),
});

export const invitations = createInvitations(api);

/**
 * @info - A signed-out visitor signs in or signs up and comes back. The token is kept for this
 * tab only (sessionStorage), stamped with the time it was saved, read once, and only a path
 * under /invite/ is ever returned, so the key cannot be used to redirect somewhere else.
 * A token older than seven days is dropped so it cannot fire on a later, unrelated sign-in.
 */
export const PENDING_INVITE_KEY = "reportlee.invite.pending";
export const PENDING_INVITE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{16,128}$/;

export function rememberInvite(
  storage: TokenStorage | null,
  token: string,
  now: number = Date.now(),
) {
  if (!storage || !TOKEN_SHAPE.test(token)) return;
  try {
    storage.setItem(PENDING_INVITE_KEY, `${token}:${now}`);
  } catch {
    /* @info - Blocked storage only costs the person one more click on the link. */
  }
}

/** True when an invitation is waiting on this tab. Does not consume it. */
export function hasPendingInvite(
  storage: TokenStorage | null,
  now: number = Date.now(),
): boolean {
  return readPending(storage, now) !== null;
}

function readPending(storage: TokenStorage | null, now: number): string | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(PENDING_INVITE_KEY);
    if (!raw) return null;
    const [token, stamp] = raw.split(":");
    if (!token || !TOKEN_SHAPE.test(token)) return null;
    /* @info - A value with no stamp predates the expiry rule and is still honoured once. */
    if (stamp !== undefined) {
      const savedAt = Number(stamp);
      if (
        !Number.isFinite(savedAt) ||
        now - savedAt > PENDING_INVITE_MAX_AGE_MS
      )
        return null;
    }
    return token;
  } catch {
    return null;
  }
}

/** The path to return to after sign-in, or null. Consumes the stored token. */
export function takePendingInvitePath(
  storage: TokenStorage | null,
  now: number = Date.now(),
): string | null {
  if (!storage) return null;
  const token = readPending(storage, now);
  try {
    storage.removeItem(PENDING_INVITE_KEY);
  } catch {
    /* @info - Nothing to clean up if storage is blocked. */
  }
  return token ? `/invite/${token}` : null;
}

/**
 * Where a person goes once a session exists: a waiting invitation first, otherwise the flow's
 * own destination. The one place sign-up, the code screen and every sign-in agree.
 */
export function destinationAfterSession(
  storage: TokenStorage | null,
  fallback: string,
  now: number = Date.now(),
): string {
  return takePendingInvitePath(storage, now) ?? fallback;
}

/**
 * @info - The invited address, kept for this tab so the sign-up and sign-in forms can start with
 * it filled in. It is a starting value only: the person can change it, and the server still
 * matches the verified email on accept.
 */
export const INVITED_EMAIL_KEY = "reportlee.invite.email";

export function rememberInvitedEmail(
  storage: TokenStorage | null,
  email: string,
) {
  if (!storage) return;
  try {
    storage.setItem(INVITED_EMAIL_KEY, email);
  } catch {
    /* @info - Blocked storage only means the field starts empty. */
  }
}

export function invitedEmail(storage: TokenStorage | null): string {
  try {
    return storage?.getItem(INVITED_EMAIL_KEY) ?? "";
  } catch {
    return "";
  }
}
