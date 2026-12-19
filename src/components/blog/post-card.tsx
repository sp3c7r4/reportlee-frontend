import Link from "next/link";
import { formatPostDate, type PublicPostSummary, postPath } from "@/lib/blog";

export function PostCard({ post }: { post: PublicPostSummary }) {
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-[#f6f7f9]">
      {post.coverUrl ? (
        // biome-ignore lint/performance/noImgElement: the cover is already sized by the uploader; the CDN host is allowed by the CSP.
        <img
          src={post.coverUrl}
          alt=""
          className="aspect-[16/9] w-full object-cover"
          loading="lazy"
        />
      ) : null}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <p className="text-[12.5px] text-ink/55">
          {formatPostDate(post.publishedAt)} · {post.readingMinutes} min read
        </p>
        <h2 className="text-[20px] leading-[1.25]">
          <Link href={postPath(post.slug)} className="hover:underline">
            {post.title}
          </Link>
        </h2>
        {post.excerpt ? (
          <p className="text-[14.5px] text-ink/70">{post.excerpt}</p>
        ) : null}
        {post.tags.length > 0 ? (
          <ul className="m-0 mt-auto flex list-none flex-wrap gap-1.5 p-0 pt-2">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/blog?tag=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-white px-2.5 py-1 text-[12px] text-ink/70"
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
}
