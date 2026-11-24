/**
 * The signed-in person and their memberships.
 *
 * `GET /auth/me` answers who this is. `GET /me/memberships` answers where they can be: a
 * User is one identity, and the role, the Workspace and the Space live on a Membership
 * (ADR 0001). A person can belong to several Workspaces, so the frame needs the
 * membership, not just the user.
 *
 * Nothing here guards anything. Which membership is active is `src/lib/frame.ts`. Every
 * permission is the server's.
 */

import { type ApiResult, api } from "./api.ts";

export type Role = "staff" | "head" | "admin";
export type Plan = "starter" | "team" | "enterprise";

/** `GET /auth/me`. Only the fields the app reads; the DTO has more columns. */
export type Me = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
  onboarded: boolean;
  roles: string[];
};

/** The person as the frame draws them. */
export type User = { id: string; name: string; email: string };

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
  user: User;
  memberships: Membership[];
  workspaces: Workspace[];
  lastWorkspaceId: string | null;
};

export type MeClient = {
  fetchMe(): Promise<ApiResult<Me>>;
  fetchMemberships(): Promise<ApiResult<Session>>;
  setLastWorkspace(workspaceId: string): Promise<ApiResult<void>>;
};

export function createMe(client: typeof api): MeClient {
  return {
    fetchMe: () => client.get<Me>("/auth/me"),

    fetchMemberships: async () => {
      const result = await client.get<Session>("/me/memberships");
      if (!result.ok) return result;
      /* The API omits these on an account with nothing yet, and an absent list is an
       * empty one: a frame that has to guard `undefined` everywhere is a frame that
       * forgets somewhere. */
      return {
        ok: true,
        data: {
          user: result.data.user,
          memberships: result.data.memberships ?? [],
          workspaces: result.data.workspaces ?? [],
          lastWorkspaceId: result.data.lastWorkspaceId ?? null,
        },
      };
    },

    setLastWorkspace: async (workspaceId) => {
      const result = await client.put<void>("/me/last-workspace", {
        workspaceId,
      });
      return result.ok ? { ok: true, data: undefined } : result;
    },
  };
}

export const me = createMe(api);
