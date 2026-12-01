/**
 * What the frame decides, with no React and no fetch.
 *
 * Two questions. Which membership is the person looking at, and what should the frame
 * draw while the two session calls are still out. Both are pure, which is the only
 * reason the awkward cases (an empty membership list, a remembered Workspace they have
 * left, one call failing while the other works) can be asserted at all.
 */

import type { ApiResult } from "./api.ts";
import type { Me, Membership, Session, Workspace } from "./me.ts";

export type ActiveMembership = { membership: Membership; workspace: Workspace };

/**
 * The last used Workspace when the person is still a member of it, otherwise the first
 * one. A stale id is a device that switched accounts, not an error.
 */
export function pickActive(session: Session): ActiveMembership | null {
  const wanted = session.lastWorkspaceId;
  const membership =
    session.memberships.find((m) => m.workspaceId === wanted) ??
    session.memberships[0];
  if (!membership) return null;
  const workspace = session.workspaces.find(
    (w) => w.id === membership.workspaceId,
  );
  return workspace ? { membership, workspace } : null;
}

export type FrameUser = Session["user"];

export type FrameState =
  | { kind: "loading" }
  /** The call failed but the tokens are still there: retry, do not sign anyone out. */
  | { kind: "failed"; message: string }
  | { kind: "signed-out" }
  | { kind: "no-membership"; user: FrameUser }
  | {
      kind: "ready";
      user: FrameUser;
      memberships: Membership[];
      workspaces: Workspace[];
      active: ActiveMembership;
    };

/**
 * `null` means the call has not answered yet. A failure means the answer arrived and was
 * no good, which is a different thing from no answer at all: one is a frame that is
 * still loading, the other is a frame that has to say something.
 */
export function frameState(input: {
  me: ApiResult<Me> | null;
  memberships: ApiResult<Session> | null;
  hasSession: boolean;
}): FrameState {
  const { me, memberships, hasSession } = input;
  if (!me || !memberships) return { kind: "loading" };

  if (!me.ok) {
    return hasSession
      ? { kind: "failed", message: me.message }
      : { kind: "signed-out" };
  }
  if (!memberships.ok) {
    return hasSession
      ? { kind: "failed", message: memberships.message }
      : { kind: "signed-out" };
  }

  const session = memberships.data;

  /* No memberships at all is the one case that means "nothing to show yet". A membership
   * whose Workspace is missing from the payload is a different thing: a half answer, not a
   * new account, and sending that person to create a workspace would be a lie. */
  if (session.memberships.length === 0) {
    return { kind: "no-membership", user: session.user };
  }

  const active = pickActive(session);
  if (!active) {
    return {
      kind: "failed",
      message: "We could not open your workspace. Try again.",
    };
  }

  return {
    kind: "ready",
    user: session.user,
    memberships: session.memberships,
    workspaces: session.workspaces,
    active,
  };
}

/** @info - "1 member", never "1 members". */
export const memberCountLabel = (count: number): string =>
  `${count} ${count === 1 ? "member" : "members"}`;
