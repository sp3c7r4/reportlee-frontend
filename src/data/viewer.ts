/**
 * The labels a role is drawn with.
 *
 * The types live in `src/lib/me.ts`, which is the API's shape, so there is one
 * definition of a Membership, a Workspace and a User. Nothing else lives here now.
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

export const ROLE_LABEL: Record<Role, string> = {
  staff: "Staff",
  head: "Head of Space",
  admin: "Workspace Admin",
};
