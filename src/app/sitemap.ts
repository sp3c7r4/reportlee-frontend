import type { MetadataRoute } from "next";
import { postPath, SITE_URL } from "@/lib/blog";
import { cachedList } from "@/lib/blog-cached";

/* @info - Pages that exist, plus every published post. Walks the cursor so a long archive is not cut at the first page. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base: MetadataRoute.Sitemap = ["", "/blog", "/privacy", "/terms"].map(
    (path) => ({
      url: `${SITE_URL}${path}`,
    }),
  );
  const posts: MetadataRoute.Sitemap = [];
  let cursor: string | undefined;
  for (let page = 0; page < 20; page++) {
    const list = await cachedList(undefined, cursor);
    if (!list.ok) break;
    for (const post of list.data.items) {
      posts.push({
        url: `${SITE_URL}${postPath(post.slug)}`,
        lastModified: post.publishedAt,
      });
    }
    if (!list.data.nextCursor) break;
    cursor = list.data.nextCursor;
  }
  return [...base, ...posts];
}
