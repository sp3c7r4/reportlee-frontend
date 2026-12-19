import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BlogFrame } from "@/components/blog/blog-frame";
import { PostCard } from "@/components/blog/post-card";
import { SITE_URL } from "@/lib/blog";
import { cachedList, cachedTags } from "@/lib/blog-cached";

export const metadata: Metadata = {
  title: "Blog | Reportlee",
  description: "News, guides and release notes from the Reportlee team.",
  alternates: { canonical: `${SITE_URL}/blog` },
};

async function Posts({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string; cursor?: string }>;
}) {
  const { tag, cursor } = await searchParams;
  const [list, tags] = await Promise.all([
    cachedList(tag, cursor),
    cachedTags(),
  ]);

  if (!list.ok) {
    return (
      <p role="alert" className="text-[15px]">
        Posts could not load.{" "}
        <Link href="/blog" className="underline">
          Try again
        </Link>
      </p>
    );
  }
  return (
    <>
      {tags.ok && tags.data.length > 0 ? (
        <nav aria-label="Tags" className="mb-6 flex flex-wrap gap-2">
          <Link
            href="/blog"
            className={`rounded-full px-3 py-1.5 text-[13px] ${tag ? "bg-[#f6f7f9]" : "bg-[#111114] text-white"}`}
          >
            All
          </Link>
          {tags.data.map((t) => (
            <Link
              key={t.tag}
              href={`/blog?tag=${encodeURIComponent(t.tag)}`}
              className={`rounded-full px-3 py-1.5 text-[13px] ${tag === t.tag ? "bg-[#111114] text-white" : "bg-[#f6f7f9]"}`}
            >
              {t.tag} ({t.count})
            </Link>
          ))}
        </nav>
      ) : null}
      {list.data.items.length === 0 ? (
        <p className="text-[15px] text-ink/60">No posts yet.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.data.items.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      )}
      {list.data.nextCursor ? (
        <p className="mt-8">
          <Link
            href={`/blog?${new URLSearchParams({ ...(tag ? { tag } : {}), cursor: list.data.nextCursor }).toString()}`}
            className="rounded-xl bg-[#f6f7f9] px-4 py-2.5 text-[14px]"
          >
            Older posts
          </Link>
        </p>
      ) : null}
    </>
  );
}

export default function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string; cursor?: string }>;
}) {
  return (
    <BlogFrame>
      <h1 className="mb-6 text-[34px] tracking-[-0.02em]">Blog</h1>
      <Suspense
        fallback={<p className="text-[15px] text-ink/55">Loading posts</p>}
      >
        <Posts searchParams={searchParams} />
      </Suspense>
    </BlogFrame>
  );
}
