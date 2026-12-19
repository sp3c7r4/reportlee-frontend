import { adminApi } from "./client.ts";

export type PostStatus = "draft" | "published" | "archived";

export type AdminPost = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  bodyHtml: string;
  tags: string[];
  coverKey: string | null;
  coverUrl: string | null;
  status: PostStatus;
  publishedAt: string | null;
  slugLocked: boolean;
  version: number;
  authorName: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PostUpdate = {
  version: number;
  title?: string;
  slug?: string;
  excerpt?: string;
  body?: string;
  tags?: string[];
  coverKey?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
};

/** The UI says "Scheduled" for a published post dated in the future. */
export function displayStatus(
  post: Pick<AdminPost, "status" | "publishedAt">,
  now: number = Date.now(),
): "Draft" | "Scheduled" | "Published" | "Archived" {
  if (post.status === "archived") return "Archived";
  if (post.status === "draft") return "Draft";
  return post.publishedAt && Date.parse(post.publishedAt) > now
    ? "Scheduled"
    : "Published";
}

/** Mirrors the server's slug generation so the field fills in as the title is typed. */
export function slugFrom(title: string): string {
  return (
    title
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 74)
      .replace(/-+$/g, "") || "post"
  );
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const adminBlog = {
  list: (status?: PostStatus) =>
    adminApi.get<{ items: AdminPost[]; nextCursor: string | null }>(
      `/admin/blog/posts${status ? `?status=${status}` : ""}`,
    ),
  get: (id: string) => adminApi.get<AdminPost>(`/admin/blog/posts/${id}`),
  create: (title: string) =>
    adminApi.post<AdminPost>("/admin/blog/posts", { title }),
  update: (id: string, input: PostUpdate) =>
    adminApi.patch<AdminPost>(`/admin/blog/posts/${id}`, input),
  publish: (id: string, version: number, publishAt?: string) =>
    adminApi.post<AdminPost>(`/admin/blog/posts/${id}/publish`, {
      version,
      ...(publishAt ? { publishAt } : {}),
    }),
  unpublish: (id: string, version: number) =>
    adminApi.post<AdminPost>(`/admin/blog/posts/${id}/unpublish`, { version }),
  archive: (id: string, version: number) =>
    adminApi.post<AdminPost>(`/admin/blog/posts/${id}/archive`, { version }),
  cover: (id: string, file: { name: string; type: string; size: number }) =>
    adminApi.post<{ uploadUrl: string; key: string }>(
      `/admin/blog/posts/${id}/cover`,
      { filename: file.name, contentType: file.type, size: file.size },
    ),
};
