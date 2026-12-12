import { type ApiResult, api } from "./api.ts";

/**
 * The notification vocabulary, with no React, so a Node test can hold the count rule
 * and the badge's cap without a browser.
 *
 * The pure rules come first; the API calls are at the end of the file.
 */

export type NotificationKind =
  | "decision"
  | "comment"
  | "task"
  | "invitation"
  | "security";

/** The categories a person may turn email copies off for. Two of them are fixed. */
export type NotificationCategory =
  | "decisions"
  | "comments"
  | "tasks"
  | "summaries"
  | "invitations"
  | "security";

export type Notification = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href: string;
};

/** Categories whose email copy cannot be switched off, and the sentence that says why. */
export const FIXED_CATEGORIES: NotificationCategory[] = [
  "invitations",
  "security",
];

export function unreadCount(items: Notification[]): number {
  return items.filter((item) => !item.read).length;
}

/**
 * A badge cannot grow forever. Above 99 the count stops being a number a person reads,
 * so it collapses to a ceiling the layout can hold.
 */
export function badgeLabel(unread: number): string | null {
  if (unread <= 0) return null;
  return unread > 99 ? "99+" : String(unread);
}

/* ---------------------------------------------------------------------------------
 * The API calls: `GET /notifications`, `/notifications/unread-count`,
 * `PATCH /notifications/:id/read`, `POST /notifications/read-all`.
 * -------------------------------------------------------------------------------*/

/** One row as the server sends it. `metadata` is the event: its kind, its switch and its in-app link. */
export type NotificationDto = {
  id: number;
  title: string;
  message: string;
  metadata: { kind?: string; category?: string; href?: string };
  read: boolean;
  createdAt: string;
};

const KIND_OF: Record<string, NotificationKind> = {
  "report.submitted": "decision",
  "report.decided": "decision",
  "comment.posted": "comment",
  "invitation.sent": "invitation",
  "member.joined": "invitation",
  "role.changed": "invitation",
};

/**
 * @info - The link is followed on click, so only an in-app path is kept. Anything else
 * (an address, a protocol-relative path) becomes the dashboard rather than a way off the site.
 */
const safeHref = (href: string | undefined): string =>
  href?.startsWith("/") && !href.startsWith("//") && !href.includes("\\")
    ? href
    : "/dashboard";

export function toNotification(dto: NotificationDto): Notification {
  return {
    id: String(dto.id),
    kind: KIND_OF[dto.metadata?.kind ?? ""] ?? "security",
    title: dto.title,
    body: dto.message,
    at: dto.createdAt,
    read: dto.read,
    href: safeHref(dto.metadata?.href),
  };
}

export const createNotificationsApi = (client: typeof api) => ({
  list: async (): Promise<ApiResult<Notification[]>> => {
    const result = await client.get<{ items: NotificationDto[] }>(
      "/notifications",
    );
    if (!result.ok) return result;
    return { ok: true, data: (result.data.items ?? []).map(toNotification) };
  },

  unread: async (): Promise<ApiResult<number>> => {
    const result = await client.get<{ count: number }>(
      "/notifications/unread-count",
    );
    return result.ok ? { ok: true, data: result.data.count } : result;
  },

  markRead: (id: string) =>
    client.patch<{ updated: boolean }>(`/notifications/${id}/read`, {}),

  markAllRead: () =>
    client.post<{ message: string }>("/notifications/read-all", {}),
});

export const notificationsApi = createNotificationsApi(api);
