/**
 * Workspaces, as the API answers them.
 *
 * Two calls and no rules: who may create a Workspace, which slug is free and whether an
 * email is verified are decided on the server, and the screen only reports the answer.
 * Spaces and invitations already live in `src/lib/members.ts`; this module adds the one
 * call that had no caller, plus the address hint the first step asks for.
 */

import { type ApiResult, api } from "./api.ts";
import type { Membership, Workspace } from "./me.ts";

/** `POST /workspaces`: the Workspace and the Admin membership created with it. */
export type WorkspaceCreated = {
  workspace: Workspace;
  membership: Membership;
};

/** `GET /workspaces/slug-available`: advisory only, the create call decides. */
export type SlugCheck = {
  available: boolean;
  reason?: "invalid" | "reserved" | "taken";
};

export type WorkspacesClient = ReturnType<typeof createWorkspaces>;

export function createWorkspaces(client: typeof api) {
  return {
    create: (
      name: string,
      slug: string,
    ): Promise<ApiResult<WorkspaceCreated>> =>
      client.post<WorkspaceCreated>("/workspaces", { name, slug }),

    slugAvailable: (slug: string): Promise<ApiResult<SlugCheck>> =>
      client.get<SlugCheck>(
        `/workspaces/slug-available?slug=${encodeURIComponent(slug)}`,
      ),
  };
}

export const workspaces = createWorkspaces(api);
