"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { BlogBodyEditor } from "@/components/admin/blog-body-editor";
import { Button } from "@/components/ui/button";
import {
  type AdminPost,
  adminBlog,
  displayStatus,
  SLUG_PATTERN,
  slugFrom,
} from "@/lib/admin/blog";
import { putWithProgress } from "@/lib/attachment-upload";

type Form = {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  tags: string;
  coverKey: string | null;
  seoTitle: string;
  seoDescription: string;
};

const toForm = (post: AdminPost): Form => ({
  title: post.title,
  slug: post.slug,
  excerpt: post.excerpt,
  body: post.bodyHtml,
  tags: post.tags.join(", "),
  coverKey: post.coverKey,
  seoTitle: post.seoTitle ?? "",
  seoDescription: post.seoDescription ?? "",
});

const parseTags = (value: string) => [
  ...new Set(
    value
      .split(",")
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean),
  ),
];

const CHANGED = /changed since/i;

export function BlogEditor({ id }: { id: string }) {
  const [post, setPost] = useState<AdminPost | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [coverProgress, setCoverProgress] = useState<number | null>(null);
  const [publishAt, setPublishAt] = useState("");
  const bannerRef = useRef<HTMLDivElement>(null);

  /* @info - Save sits at the foot of a long form, so a failure is brought into view rather than left above the fold. */
  useEffect(() => {
    if (banner)
      bannerRef.current?.scrollIntoView({
        block: "center",
        behavior: "smooth",
      });
  }, [banner]);

  const load = useCallback(async () => {
    setLoadError(null);
    const result = await adminBlog.get(id);
    if (!result.ok) return setLoadError(result.message);
    setPost(result.data);
    setForm(toForm(result.data));
    setDirty(false);
    setConflict(false);
    setSlugTouched(result.data.slugLocked || result.data.status !== "draft");
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const change = (patch: Partial<Form>) => {
    setForm((current) => (current ? { ...current, ...patch } : current));
    setDirty(true);
    setBanner(null);
  };

  /** Sends the whole form with the version it was loaded at. Answers the saved post, or null. */
  const save = useCallback(
    async (overrides: Partial<Form> = {}): Promise<AdminPost | null> => {
      if (!post || !form) return null;
      const next = { ...form, ...overrides };
      setErrors({});
      if (!SLUG_PATTERN.test(next.slug)) {
        setErrors({ slug: "Use lowercase letters, numbers and hyphens." });
        return null;
      }
      const result = await adminBlog.update(post.id, {
        version: post.version,
        title: next.title,
        ...(post.slugLocked ? {} : { slug: next.slug }),
        excerpt: next.excerpt,
        body: next.body,
        tags: parseTags(next.tags),
        coverKey: next.coverKey,
        seoTitle: next.seoTitle || null,
        seoDescription: next.seoDescription || null,
      });
      if (!result.ok) {
        /* @info - A stale version keeps the operator's text on screen; reloading would erase it. */
        if (CHANGED.test(result.message)) setConflict(true);
        setErrors({
          ...(/address/i.test(result.message) ? { slug: result.message } : {}),
          ...(result.fieldErrors ?? {}),
        });
        setBanner(result.message);
        return null;
      }
      setPost(result.data);
      setDirty(false);
      return result.data;
    },
    [post, form],
  );

  async function run(
    action: (current: AdminPost) => Promise<AdminPost | null>,
  ) {
    setBusy(true);
    setBanner(null);
    const saved = dirty ? await save() : post;
    if (saved) {
      const done = await action(saved);
      if (done) {
        setPost(done);
        setForm(toForm(done));
        setDirty(false);
      }
    }
    setBusy(false);
  }

  const failed = (message: string, fields?: Record<string, string>) => {
    /* @info - A slug problem belongs beside the slug field, not only in the banner. */
    const slugIssue: Record<string, string> = /address/i.test(message)
      ? { slug: message }
      : {};
    setBanner(message);
    setErrors({ ...slugIssue, ...(fields ?? {}) });
    if (CHANGED.test(message)) setConflict(true);
    return null;
  };

  async function uploadCover(file: File) {
    if (!post) return;
    setBanner(null);
    const signed = await adminBlog.cover(post.id, {
      name: file.name,
      type: file.type,
      size: file.size,
    });
    if (!signed.ok)
      return setBanner(signed.fieldErrors?.file ?? signed.message);
    setCoverProgress(0);
    const sent = await putWithProgress(
      signed.data.uploadUrl,
      file,
      setCoverProgress,
    );
    setCoverProgress(null);
    if (!sent.ok) return setBanner(sent.message);
    setBusy(true);
    const saved = await save({ coverKey: signed.data.key });
    if (saved)
      setForm((current) =>
        current ? { ...current, coverKey: saved.coverKey } : current,
      );
    setBusy(false);
  }

  if (loadError) {
    return (
      <div role="alert" className="flex items-center gap-3 text-[14px]">
        {loadError}
        <Button variant="outline" size="sm" onClick={() => void load()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!post || !form)
    return <p className="text-[14px] text-ink/55">Loading the post</p>;

  const status = displayStatus(post);
  const input =
    "h-10 w-full rounded-xl border border-hairline px-3 text-[14px]";

  return (
    <section className="flex max-w-3xl flex-col gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <Link href="/admin/blog" className="text-[13px] text-ink/60 underline">
          All posts
        </Link>
        <span className="rounded-full bg-surface-muted px-2.5 py-1 text-[12.5px]">
          {status}
        </span>
        {dirty ? (
          <span className="text-[12.5px] text-ink/55">Unsaved changes</span>
        ) : null}
        <Link
          href={`/admin/blog/${post.id}/preview`}
          className="ml-auto text-[13.5px] underline"
        >
          Preview
        </Link>
      </header>

      {banner ? (
        <div
          ref={bannerRef}
          role="alert"
          className="rounded-xl bg-[#fde8e8] px-4 py-3 text-[14px] dark:bg-[#3d2224]"
        >
          {banner}
          {conflict ? (
            <Button
              variant="outline"
              size="sm"
              className="ml-3"
              onClick={() => void load()}
            >
              Reload the latest (loses your changes)
            </Button>
          ) : null}
        </div>
      ) : null}

      <label className="flex flex-col gap-1 text-[13px]">
        Title
        <input
          className={input}
          value={form.title}
          onChange={(event) =>
            change({
              title: event.target.value,
              ...(slugTouched ? {} : { slug: slugFrom(event.target.value) }),
            })
          }
        />
        {errors.title ? (
          <span className="text-[#d42a2f]">{errors.title}</span>
        ) : null}
      </label>

      <label className="flex flex-col gap-1 text-[13px]">
        Address (/blog/...)
        <input
          className={input}
          value={form.slug}
          disabled={post.slugLocked}
          onChange={(event) => {
            setSlugTouched(true);
            change({ slug: event.target.value.toLowerCase() });
          }}
        />
        {post.slugLocked ? (
          <span className="text-ink/55">
            This address cannot change after publishing.
          </span>
        ) : null}
        {errors.slug ? (
          <span className="text-[#d42a2f]">{errors.slug}</span>
        ) : null}
      </label>

      <label className="flex flex-col gap-1 text-[13px]">
        Excerpt <span className="text-ink/55">{form.excerpt.length} / 300</span>
        <textarea
          className="min-h-20 w-full rounded-xl border border-hairline px-3 py-2 text-[14px]"
          maxLength={300}
          value={form.excerpt}
          onChange={(event) => change({ excerpt: event.target.value })}
        />
        {errors.excerpt ? (
          <span className="text-[#d42a2f]">{errors.excerpt}</span>
        ) : null}
      </label>

      <div className="flex flex-col gap-2 text-[13px]">
        Cover image
        {form.coverKey ? (
          <p className="text-ink/60">
            A cover is attached. Choose a file to replace it.
          </p>
        ) : null}
        <input
          type="file"
          className="block w-full text-[13px] file:mr-3 file:rounded-full file:border-0 file:bg-surface-muted file:px-4 file:py-2 file:text-[13px] file:text-ink hover:file:bg-[#eef0f3]"
          accept=".png,.jpg,.jpeg,.webp"
          aria-label="Cover image"
          disabled={busy || coverProgress !== null}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void uploadCover(file);
            event.target.value = "";
          }}
        />
        {coverProgress !== null ? (
          <span
            role="progressbar"
            aria-valuenow={coverProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="block h-1 overflow-hidden rounded-full bg-ink/10"
          >
            <span
              className="block h-full bg-[#257de0]"
              style={{ width: `${coverProgress}%` }}
            />
          </span>
        ) : null}
        {errors.file ? (
          <span className="text-[#d42a2f]">{errors.file}</span>
        ) : null}
      </div>

      <label className="flex flex-col gap-1 text-[13px]">
        Tags (separated by commas, up to 5)
        <input
          className={input}
          value={form.tags}
          onChange={(event) => change({ tags: event.target.value })}
        />
        {errors.tags ? (
          <span className="text-[#d42a2f]">{errors.tags}</span>
        ) : null}
      </label>

      <div className="flex flex-col gap-1 text-[13px]">
        Post
        <BlogBodyEditor
          value={form.body}
          onChange={(html) => change({ body: html })}
        />
        {errors.body ? (
          <span className="text-[#d42a2f]">{errors.body}</span>
        ) : null}
      </div>

      <fieldset className="grid gap-3 rounded-xl border border-hairline p-4 text-[13px]">
        <legend className="px-1">Search engines</legend>
        <label className="flex flex-col gap-1">
          Title <span className="text-ink/55">{form.seoTitle.length} / 70</span>
          <input
            className={input}
            maxLength={70}
            value={form.seoTitle}
            onChange={(event) => change({ seoTitle: event.target.value })}
          />
        </label>
        <label className="flex flex-col gap-1">
          Description{" "}
          <span className="text-ink/55">
            {form.seoDescription.length} / 160
          </span>
          <textarea
            className="min-h-16 w-full rounded-xl border border-hairline px-3 py-2 text-[14px]"
            maxLength={160}
            value={form.seoDescription}
            onChange={(event) => change({ seoDescription: event.target.value })}
          />
        </label>
      </fieldset>

      <div className="flex flex-wrap items-end gap-2 border-hairline border-t pt-4">
        <Button
          disabled={busy || !dirty}
          onClick={() => void run(async (p) => p)}
        >
          {busy ? "Saving" : "Save"}
        </Button>
        {post.status !== "published" ? (
          <>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() =>
                void run(async (p) => {
                  const r = await adminBlog.publish(p.id, p.version);
                  return r.ok ? r.data : failed(r.message, r.fieldErrors);
                })
              }
            >
              Publish now
            </Button>
            <label className="flex flex-col gap-1 text-[12.5px]">
              Schedule for
              <input
                type="datetime-local"
                className="h-10 rounded-xl border border-hairline px-2 text-[13px]"
                value={publishAt}
                onChange={(event) => setPublishAt(event.target.value)}
              />
            </label>
            <Button
              variant="outline"
              disabled={busy || !publishAt}
              onClick={() =>
                void run(async (p) => {
                  const r = await adminBlog.publish(
                    p.id,
                    p.version,
                    new Date(publishAt).toISOString(),
                  );
                  return r.ok ? r.data : failed(r.message, r.fieldErrors);
                })
              }
            >
              Schedule
            </Button>
          </>
        ) : (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() =>
              void run(async (p) => {
                const r = await adminBlog.unpublish(p.id, p.version);
                return r.ok ? r.data : failed(r.message);
              })
            }
          >
            Unpublish
          </Button>
        )}
        {post.status !== "archived" ? (
          <Button
            variant="outline"
            disabled={busy}
            onClick={() =>
              void run(async (p) => {
                const r = await adminBlog.archive(p.id, p.version);
                return r.ok ? r.data : failed(r.message);
              })
            }
          >
            Archive
          </Button>
        ) : null}
      </div>
    </section>
  );
}
