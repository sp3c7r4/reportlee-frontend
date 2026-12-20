"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  type AdminPost,
  adminBlog,
  displayStatus,
  type PostStatus,
} from "@/lib/admin/blog";

const FILTERS: { label: string; value: PostStatus | undefined }[] = [
  { label: "All", value: undefined },
  { label: "Drafts", value: "draft" },
  { label: "Published", value: "published" },
  { label: "Archived", value: "archived" },
];

const CHIP = {
  Draft: "bg-white text-ink/70",
  Scheduled: "bg-[#fff4d6] text-[#7a5a00]",
  Published: "bg-[#e3f5e8] text-[#1c6b34]",
  Archived: "bg-white text-ink/45",
} as const;

export function BlogList() {
  const router = useRouter();
  const [filter, setFilter] = useState<PostStatus | undefined>(undefined);
  const [posts, setPosts] = useState<AdminPost[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailure(null);
    setPosts(null);
    const result = await adminBlog.list(filter);
    if (result.ok) setPosts(result.data.items);
    else setFailure(result.message);
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function create(event: FormEvent) {
    event.preventDefault();
    setProblem(null);
    setCreating(true);
    const result = await adminBlog.create(title.trim());
    setCreating(false);
    if (!result.ok)
      return setProblem(result.fieldErrors?.title ?? result.message);
    router.push(`/admin/blog/${result.data.id}`);
  }

  return (
    <section className="flex max-w-4xl flex-col gap-6">
      <header>
        <h1 className="text-[26px] tracking-[-0.02em]">Blog</h1>
        <p className="text-[14px] text-ink/60">
          Write, schedule and publish posts for the public site.
        </p>
      </header>

      <form onSubmit={create} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-60 flex-1 flex-col gap-1 text-[13px]">
          New post title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="h-10 rounded-xl border border-hairline px-3 text-[14px]"
          />
        </label>
        <Button type="submit" disabled={creating}>
          {creating ? "Creating" : "New post"}
        </Button>
        {problem ? (
          <p role="alert" className="w-full text-[13px] text-[#d42a2f]">
            {problem}
          </p>
        ) : null}
      </form>

      <div className="flex gap-1.5" role="tablist" aria-label="Filter posts">
        {FILTERS.map((item) => (
          <button
            key={item.label}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            onClick={() => setFilter(item.value)}
            className={`rounded-full px-3 py-1.5 text-[13px] ${filter === item.value ? "bg-ink text-white" : "bg-surface-muted text-ink/70"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {failure ? (
        <div role="alert" className="flex items-center gap-3 text-[14px]">
          {failure}
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : posts === null ? (
        <p className="text-[14px] text-ink/55">Loading posts</p>
      ) : posts.length === 0 ? (
        <p className="text-[14px] text-ink/55">No posts here yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {posts.map((post) => (
            <li key={post.id}>
              <Link
                href={`/admin/blog/${post.id}`}
                className="flex items-center gap-3 rounded-xl bg-surface-muted px-4 py-3 hover:bg-[#eef0f3]"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px]">
                    {post.title}
                  </span>
                  <span className="block truncate text-[12.5px] text-ink/55">
                    /{post.slug}{" "}
                    {post.authorName ? `by ${post.authorName}` : ""}
                  </span>
                </span>
                <span
                  className={`rounded-full px-2.5 py-1 text-[12px] ${CHIP[displayStatus(post)]}`}
                >
                  {displayStatus(post)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
