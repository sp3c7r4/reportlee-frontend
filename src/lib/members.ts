/**
 * Members, invitations and Spaces, as the API answers them.
 *
 * The rules about who may invite whom, what a seat costs and why a control is disabled
 * live in `src/lib/people.ts` and `src/lib/spaces.ts`, and stay there. This module only
 * carries the requests and the shapes.
 *
 * Every write is followed by a re-read by the screen, not by this module: the server
 * decides the result, and a role change can move a person between Spaces.
 */

import { type ApiResult, api } from "./api.ts";
import type { Role } from "./me.ts";

/** `GET /workspaces/:wsId/members`. `email` arrives for an Admin only (P9). */
export type RosterMemberDto = {
  membershipId: string;
  name: string;
  role: Role;
  space: string | null;
  spaceId: string | null;
  active: boolean;
  joinedAt: string;
  email?: string;
};

export type InvitationDto = {
  id: string;
  email: string;
  role: Role;
  space: string | null;
  spaceId: string | null;
  sentAt: string;
  /** The server's word on whether the invitation has run out. */
  expired?: boolean;
  /** Present on the create response only: the link the API would email. */
  inviteUrl?: string;
};

export type KpiTemplateRow = { name: string; unit: string };

export type SpaceSummaryDto = {
  id: string;
  name: string;
  headMembershipId: string | null;
  archived: boolean;
  kpiTemplate: KpiTemplateRow[];
  memberCount: number;
};

export type NewInvitation = {
  email: string;
  role: Role;
  spaceId?: string | null;
};

export type MemberPatch = {
  role?: Role;
  spaceId?: string | null;
  active?: boolean;
};

export type SpacePatch = {
  name?: string;
  headMembershipId?: string | null;
  archived?: boolean;
  kpiTemplate?: KpiTemplateRow[];
};

export type MembersClient = ReturnType<typeof createMembers>;

const list = <T>(value: T[] | null | undefined): T[] => value ?? [];

export function createMembers(client: typeof api) {
  return {
    listMembers: async (workspaceId: string) => {
      const result = await client.get<RosterMemberDto[]>(
        `/workspaces/${workspaceId}/members`,
      );
      return result.ok
        ? { ok: true as const, data: list(result.data) }
        : result;
    },

    listInvitations: async (workspaceId: string) => {
      const result = await client.get<InvitationDto[]>(
        `/workspaces/${workspaceId}/invitations`,
      );
      return result.ok
        ? { ok: true as const, data: list(result.data) }
        : result;
    },

    inviteMembers: (workspaceId: string, rows: NewInvitation[]) =>
      client.post<InvitationDto[]>(`/workspaces/${workspaceId}/invitations`, {
        invitations: rows,
      }),

    resendInvitation: (workspaceId: string, invitationId: string) =>
      client.post<{ id: string; status: "pending" }>(
        `/workspaces/${workspaceId}/invitations/${invitationId}/resend`,
        {},
      ),

    revokeInvitation: (workspaceId: string, invitationId: string) =>
      client.del<void>(
        `/workspaces/${workspaceId}/invitations/${invitationId}`,
      ),

    updateMember: (
      workspaceId: string,
      membershipId: string,
      patch: MemberPatch,
    ) =>
      client.patch<RosterMemberDto>(
        `/workspaces/${workspaceId}/members/${membershipId}`,
        patch,
      ),

    listSpaces: async (workspaceId: string) => {
      const result = await client.get<SpaceSummaryDto[]>(
        `/workspaces/${workspaceId}/spaces`,
      );
      return result.ok
        ? { ok: true as const, data: list(result.data) }
        : result;
    },

    createSpace: (workspaceId: string, name: string) =>
      client.post<SpaceSummaryDto>(`/workspaces/${workspaceId}/spaces`, {
        name,
      }),

    updateSpace: (workspaceId: string, spaceId: string, patch: SpacePatch) =>
      client.patch<SpaceSummaryDto>(
        `/workspaces/${workspaceId}/spaces/${spaceId}`,
        patch,
      ),

    /** A write answers with nothing useful; the caller re-reads what it changed. */
    act: async (
      call: Promise<ApiResult<unknown>>,
    ): Promise<ApiResult<void>> => {
      const result = await call;
      return result.ok ? { ok: true, data: undefined } : result;
    },
  };
}

export const members = createMembers(api);

/* ---------- the screen's shapes ---------- */

import type {
  Invitation,
  RosterMember,
  SpaceSummary,
} from "../data/members.ts";

/** The roster row the People screen draws. `email` is present for an Admin only. */
export const toRosterMember = (dto: RosterMemberDto): RosterMember => ({
  membershipId: dto.membershipId,
  name: dto.name,
  role: dto.role,
  space: dto.space,
  active: dto.active,
  ...(dto.email ? { email: dto.email } : {}),
});

export const toSpaceSummary = (dto: SpaceSummaryDto): SpaceSummary => ({
  id: dto.id,
  name: dto.name,
  headMembershipId: dto.headMembershipId,
  archived: dto.archived,
  kpiTemplate: dto.kpiTemplate ?? [],
});

/**
 * An invitation. `expired` is computed here rather than by the screen, so two screens
 * cannot disagree about whether the same row has run out.
 */
export const toInvitation = (dto: InvitationDto): Invitation => ({
  id: dto.id,
  email: dto.email,
  role: dto.role,
  space: dto.space,
  sentAt: dto.sentAt,
  invitedByMembershipId: "",
  expired: dto.expired === true,
});
