import type { Operator } from "./auth.ts";
import { adminApi } from "./client.ts";

export type PlatformAuditLine = {
  id: string;
  action: string;
  actorName: string | null;
  target: string | null;
  ip: string | null;
  createdAt: string;
};

export const operatorsApi = {
  list: () => adminApi.get<Operator[]>("/admin/operators"),
  grant: (email: string) =>
    adminApi.post<Operator>("/admin/operators", { email }),
  revoke: (id: string) =>
    adminApi.del<{ id: string }>(`/admin/operators/${id}`),
  audit: (cursor?: string) =>
    adminApi.get<{ items: PlatformAuditLine[]; nextCursor: string | null }>(
      `/admin/audit${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
    ),
};

const LABELS: Record<string, string> = {
  "admin.signin": "Signed in",
  "admin.signin_failed": "Failed sign-in",
  "admin.signout": "Signed out",
  "admin.denied": "Access denied",
  "operator.granted": "Operator added",
  "operator.revoked": "Operator removed",
  "blog.created": "Post created",
  "blog.updated": "Post edited",
  "blog.published": "Post published",
  "blog.scheduled": "Post scheduled",
  "blog.unpublished": "Post unpublished",
  "blog.archived": "Post archived",
};

/** A readable name for an audit action. An unknown action shows as it is, never blank. */
export const auditLabel = (action: string) => LABELS[action] ?? action;
