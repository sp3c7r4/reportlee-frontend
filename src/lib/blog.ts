/* @info - Public blog reads for the marketing pages. Server side only, never throws: a page decides what a
 * failed read looks like. Only the fields the API documents as public exist here. */

export type PublicPostSummary = {
  slug: string;
  title: string;
  excerpt: string;
  coverUrl: string | null;
  tags: string[];
  publishedAt: string;
  readingMinutes: number;
  authorName: string | null;
};

export type PublicPost = PublicPostSummary & {
  bodyHtml: string;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type BlogTag = { tag: string; count: number };

export type BlogRead<T> =
  | { ok: true; data: T }
  | { ok: false; notFound: boolean };

const BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1"
).replace(/\/+$/, "");

async function read<T>(path: string): Promise<BlogRead<T>> {
  try {
    const response = await fetch(`${BASE}${path}`, {
      headers: { Accept: "application/json" },
    });
    if (response.status === 404) return { ok: false, notFound: true };
    if (!response.ok) return { ok: false, notFound: false };
    const payload = (await response.json()) as { data?: T };
    if (payload.data === undefined) return { ok: false, notFound: false };
    return { ok: true, data: payload.data };
  } catch {
    return { ok: false, notFound: false };
  }
}

export const blog = {
  list: (tag?: string, cursor?: string, limit?: number) => {
    const params = new URLSearchParams();
    if (limit) params.set("limit", String(limit));
    if (tag) params.set("tag", tag);
    if (cursor) params.set("cursor", cursor);
    const query = params.toString();
    return read<{ items: PublicPostSummary[]; nextCursor: string | null }>(
      `/blog/posts${query ? `?${query}` : ""}`,
    );
  },
  post: (slug: string) =>
    read<PublicPost>(`/blog/posts/${encodeURIComponent(slug)}`),
  tags: () => read<BlogTag[]>("/blog/tags"),
};

/** Where a post lives on the site. One place, so the feed, sitemap and canonical tag agree. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://reportlee.app"
).replace(/\/+$/, "");

export const postPath = (slug: string) => `/blog/${slug}`;

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export const formatPostDate = (iso: string) => DATE.format(new Date(iso));

/** Escapes text for the RSS feed. */
export const xml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
