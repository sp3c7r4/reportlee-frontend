import { postPath, SITE_URL, xml } from "@/lib/blog";
import { cachedList } from "@/lib/blog-cached";

export async function GET() {
  const list = await cachedList(undefined, undefined, 20);
  if (!list.ok) return new Response("Feed unavailable", { status: 503 });
  const items = list.data.items
    .slice(0, 20)
    .map(
      (post) =>
        `<item><title>${xml(post.title)}</title><link>${SITE_URL}${postPath(post.slug)}</link><guid isPermaLink="true">${SITE_URL}${postPath(post.slug)}</guid><pubDate>${new Date(post.publishedAt).toUTCString()}</pubDate><description>${xml(post.excerpt)}</description></item>`,
    )
    .join("");
  const body = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Reportlee Blog</title><link>${SITE_URL}/blog</link><description>News, guides and release notes from the Reportlee team.</description>${items}</channel></rss>`;
  return new Response(body, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
