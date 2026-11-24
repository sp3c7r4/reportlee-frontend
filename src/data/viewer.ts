/**
 * The labels a role is drawn with.
 *
 * The types live in `src/lib/me.ts`, which is the API's shape, so there is one
 * definition of a Membership, a Workspace and a User. The only data left here is the
 * Super Admin console's placeholder list, which `super-admin-console` replaces.
 *
 * The shape follows ADR 0001: a User is one global identity, and the role, the Workspace
 * and the Space live on a Membership.
 */

import type { Workspace } from "@/lib/me";
import type { Role } from "@/lib/nav";

export type {
  Membership,
  Plan,
  Role,
  User,
  Workspace,
} from "@/lib/me";

/** The Super Admin console's placeholder list. It is not a session input and no screen
 * outside the console reads it; the console is wired by `super-admin-console`. */
export const WORKSPACES: Workspace[] = [
  {
    id: "ws_kano",
    name: "Kano Programme Office",
    slug: "kano",
    memberCount: 7,
    plan: "starter",
    memberLimit: 10,
    aiFeatures: false,
    timeZone: "Africa/Lagos",
    locationTagging: false,
    readOnly: false,
  },
  {
    id: "ws_arthurite",
    name: "Arthurite",
    slug: "arthurite",
    memberCount: 24,
    plan: "team",
    memberLimit: null,
    aiFeatures: true,
    timeZone: "Africa/Lagos",
    locationTagging: true,
    readOnly: false,
  },
];

export const ROLE_LABEL: Record<Role, string> = {
  staff: "Staff",
  head: "Head of Space",
  admin: "Workspace Admin",
};
