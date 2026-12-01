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

export const createInvitations = (client: typeof api) => ({
  preview: (token: string) =>
    client.post<InvitationPreview>("/invitations/preview", { token }),
  accept: (token: string) =>
    client.post<InvitationAccepted>("/invitations/accept", { token }),
});

export const invitations = createInvitations(api);

/**
 * @info - A signed-out visitor signs in and comes back. The token is kept for this tab only
 * (sessionStorage), read once, and only a path under /invite/ is ever returned, so the key
 * cannot be used to redirect somewhere else.
 */
export const PENDING_INVITE_KEY = "reportlee.invite.pending";
const TOKEN_SHAPE = /^[A-Za-z0-9_-]{16,128}$/;

export function rememberInvite(storage: TokenStorage | null, token: string) {
  if (!storage || !TOKEN_SHAPE.test(token)) return;
  try {
    storage.setItem(PENDING_INVITE_KEY, token);
  } catch {
    /* @info - Blocked storage only costs the person one more click on the link. */
  }
}

/** The path to return to after sign-in, or null. Consumes the stored token. */
export function takePendingInvitePath(
  storage: TokenStorage | null,
): string | null {
  if (!storage) return null;
  try {
    const token = storage.getItem(PENDING_INVITE_KEY);
    storage.removeItem(PENDING_INVITE_KEY);
    return token && TOKEN_SHAPE.test(token) ? `/invite/${token}` : null;
  } catch {
    return null;
  }
}
