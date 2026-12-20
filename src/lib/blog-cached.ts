"use cache";

import { cacheLife } from "next/cache";
import { blog } from "./blog.ts";

/* @info - One minute fresh, five minutes stale: an unpublished post leaves the list, the feed and the sitemap within
 * the minute, with no webhook between the API and the site (blog-cms D8). */
const LIFE = { stale: 60, revalidate: 60, expire: 300 } as const;

export async function cachedList(
  tag?: string,
  cursor?: string,
  limit?: number,
) {
  cacheLife(LIFE);
  return blog.list(tag, cursor, limit);
}

export async function cachedPost(slug: string) {
  cacheLife(LIFE);
  return blog.post(slug);
}

export async function cachedTags() {
  cacheLife(LIFE);
  return blog.tags();
}
