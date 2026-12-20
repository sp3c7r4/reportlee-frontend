import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogFrame } from "@/components/blog/blog-frame";
import { PostBody } from "@/components/blog/post-body";
import { formatPostDate, postPath, SITE_URL } from "@/lib/blog";
import { cachedPost } from "@/lib/blog-cached";

type Params = Promise<{ slug: string }>;

/* @info - The post is read before any byte is sent, so an unknown slug answers a real 404 (search engines drop it)
 * instead of a 200 page that says "not found". The read is cached for a minute, so blocking costs little. */
export const instant = false;

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  const result = await cachedPost(slug);
  if (!result.ok) return { title: "Blog | Reportlee" };
  const post = result.data;
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const url = `${SITE_URL}${postPath(post.slug)}`;
  return {
    title: `${title} | Reportlee`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title,
      description,
      url,
      publishedTime: post.publishedAt,
      ...(post.coverUrl ? { images: [post.coverUrl] } : {}),
    },
    twitter: {
      card: post.coverUrl ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}

async function Post({ params }: { params: Params }) {
  const { slug } = await params;
  const result = await cachedPost(slug);
  if (!result.ok) {
    if (result.notFound) notFound();
    return (
      <p role="alert" className="text-[15px]">
        This post could not load.{" "}
        <Link href={postPath(slug)} className="underline">
          Try again
        </Link>
      </p>
    );
  }
  const post = result.data;
  /* @info - JSON-LD is built from API fields and serialised with JSON.stringify; "<" is escaped so a title cannot close the tag. */
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    datePublished: post.publishedAt,
    ...(post.authorName
      ? { author: { "@type": "Person", name: post.authorName } }
      : {}),
    ...(post.coverUrl ? { image: post.coverUrl } : {}),
    mainEntityOfPage: `${SITE_URL}${postPath(post.slug)}`,
  }).replace(/</g, "\\u003c");

  return (
    <article className="mx-auto max-w-[720px]">
      <script
        type="application/ld+json" // biome-ignore lint/security/noDangerouslySetInnerHtml: serialised JSON with "<" escaped.
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <p className="mb-3 text-[13px]">
        <Link href="/blog" className="underline">
          All posts
        </Link>
      </p>
      {post.coverUrl ? (
        // biome-ignore lint/performance/noImgElement: operator-uploaded cover from the allowed CDN host.
        <img src={post.coverUrl} alt="" className="mb-6 w-full rounded-2xl" />
      ) : null}
      <h1 className="text-[40px] leading-[1.1] tracking-[-0.02em]">
        {post.title}
      </h1>
      <p className="mt-3 text-[14px] text-ink/55">
        {post.authorName ? `${post.authorName} · ` : ""}
        {formatPostDate(post.publishedAt)} · {post.readingMinutes} min read
      </p>
      <PostBody html={post.bodyHtml} />
      {post.tags.length > 0 ? (
        <ul className="m-0 mt-8 flex list-none flex-wrap gap-2 p-0">
          {post.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={`/blog?tag=${encodeURIComponent(tag)}`}
                className="rounded-full bg-[#f6f7f9] px-3 py-1.5 text-[12.5px]"
              >
                {tag}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

export default function PostPage({ params }: { params: Params }) {
  return (
    <BlogFrame>
      <Post params={params} />
    </BlogFrame>
  );
}
