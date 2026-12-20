"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PostBody } from "@/components/blog/post-body";
import { type AdminPost, adminBlog, displayStatus } from "@/lib/admin/blog";

/** The public layout for a post, with a banner that says it is not public unless it really is. */
export function BlogPreview({ id }: { id: string }) {
  const [post, setPost] = useState<AdminPost | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    adminBlog.get(id).then((result) => {
      if (result.ok) setPost(result.data);
      else setFailure(result.message);
    });
  }, [id]);

  if (failure)
    return (
      <p role="alert" className="text-[14px]">
        {failure}
      </p>
    );
  if (!post)
    return <p className="text-[14px] text-ink/55">Loading the preview</p>;

  const live = displayStatus(post) === "Published";
  return (
    <article className="mx-auto max-w-[720px]">
      <output className="block mb-6 rounded-xl bg-[#fff4d6] px-4 py-3 text-[13.5px]">
        {live ? "This is how the live post looks." : "Preview, not published."}{" "}
        <Link href={`/admin/blog/${post.id}`} className="underline">
          Back to the editor
        </Link>
      </output>
      {post.coverUrl ? (
        // biome-ignore lint/performance/noImgElement: a preview of an operator's own upload, no optimisation needed.
        <img src={post.coverUrl} alt="" className="mb-6 w-full rounded-2xl" />
      ) : null}
      <h1 className="text-[40px] leading-[1.1] tracking-[-0.02em]">
        {post.title}
      </h1>
      <p className="mt-3 text-[14px] text-ink/55">
        {post.authorName ?? "Reportlee"}
      </p>
      <PostBody html={post.bodyHtml} />
    </article>
  );
}
