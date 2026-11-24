/**
 * The signed-in person and their memberships.
 *
 * `GET /auth/me` answers who this is. `GET /me/memberships` answers where they can
 * be: a User is one identity, and the role, the Workspace and the Space live on a
 * Membership (ADR 0001). A person can belong to more than one Workspace, so the
 * frame needs the membership, not just the user.
 *
 * Nothing here guards anything. The role chooses which navigation to draw and which
 * screen to open first; every permission is the server's.
 */

import { type ApiResult, api } from "./api.ts";

export type Role = "staff" | "head" | "admin";
export type Plan = "starter" | "team" | "enterprise";

export type Me = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  title: string | null;
  phone: string | null;
  emailVerified: boolean;
  onboarded: boolean;
  lastWorkspaceId: number | null;
  roles: string[];
};

export type Membership = {
  id: string;
  userId: string;
  workspaceId: string;
  role: Role;
  space: string | null;
  spaceId: string | null;
};

export type Workspace = {
  id: string;
  name: string;
  slug: string;
  memberCount: number;
  plan: Plan;
  memberLimit: number | null;
  aiFeatures: boolean;
  timeZone: string;
  locationTagging: boolean;
  readOnly: boolean;
};

export type Session = {
  user: { id: string; name: string; email: string };
  memberships: Membership[];
  workspaces: Workspace[];
  lastWorkspaceId: string | null;
};

/** One membership joined to its Workspace: what the frame actually renders. */
export type ActiveMembership = { membership: Membership; workspace: Workspace };

export type SessionView = Session & { active: ActiveMembership | null };

export type MeClient = {
  fetchMe(): Promise<ApiResult<Me>>;
  fetchMemberships(): Promise<ApiResult<SessionView>>;
};

/**
 * The last used Workspace when the person is still a member of it, otherwise the
 * first one. A stale id is a device that switched accounts, not an error.
 */
function pickActive(session: Session): ActiveMembership | null {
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

export function createMe(client: typeof api): MeClient {
  return {
    fetchMe: () => client.get<Me>("/auth/me"),
    fetchMemberships: async () => {
      const result = await client.get<Session>("/me/memberships");
      if (!result.ok) return result;
      const session: Session = {
        user: result.data.user,
        memberships: result.data.memberships ?? [],
        workspaces: result.data.workspaces ?? [],
        lastWorkspaceId: result.data.lastWorkspaceId ?? null,
      };
      return { ok: true, data: { ...session, active: pickActive(session) } };
    },
  };
}

export const me = createMe(api);
