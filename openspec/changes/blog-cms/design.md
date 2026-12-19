# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Body stored as sanitized HTML (Tiptap output), not Markdown | Tiptap is already in the app and the report sanitizer pattern (`sanitize-html`) is proven. One format in, one out |
| D2 | Sanitize on write, render only what was stored | The page never has to trust the editor. A CSP is the second line |
| D3 | Scheduled posts need no worker | Public queries filter `status = 'published' AND published_at <= now()`. "Scheduled" is a published row with a future date, so nothing can fail to fire |
| D4 | Slug locked after first publish | A changed slug breaks links and search ranking. A redirect table is a later change (Q3) |
| D5 | Optimistic locking with an integer `version` | Two operators, one post. Cheaper and clearer than record locks |
| D6 | Cover goes direct to the bucket under `blog/<postId>/`, shown through the CDN URL | Same direct-upload pattern as report attachments. The CDN prefix (`config.cdn.url`) already exists. Requires the `blog/` prefix to be publicly readable (Q4) |
| D7 | Public routes are separate from `/admin` routes and read only | A bug in the admin router cannot widen the public one, and the public one has no writes |
| D8 | Pages revalidate every 60 seconds, no webhook | Avoids a cross-service secret. A minute of delay on unpublish is acceptable (AC8) |
| D9 | Audit through `platform_audit_logs` | Defined in `platform-admin-console` |
| D10 | Soft delete only (`archived`) | Recoverable, and keeps slugs reserved |

## Backend

All admin routes: guards `jwt.validateToken`, `requirePlatformAdmin` (from `platform-admin-console`), Zod. Public routes: no
auth, a Redis rate limit per IP (120 per minute), the 60 second cache header.

### Admin

| Route | Body or query | Success | Errors |
|---|---|---|---|
| `GET /admin/blog/posts?status=&cursor=&limit=` | | 200 `{ items: [AdminPostSummary], nextCursor }` | 401, 403 |
| `POST /admin/blog/posts` | `{ title }` | 201 `AdminPost` (draft, slug generated) | 400, 401, 403 |
| `GET /admin/blog/posts/:id` | | 200 `AdminPost` | 404 |
| `PATCH /admin/blog/posts/:id` | `{ version, title?, slug?, excerpt?, body?, tags?, coverKey?, seoTitle?, seoDescription? }` | 200 `AdminPost` | 400 (field errors), 404, 409 (`slug`, `version`) |
| `POST /admin/blog/posts/:id/publish` | `{ version, publishAt? }` | 200 `AdminPost` | 400 (missing basics), 409 |
| `POST /admin/blog/posts/:id/unpublish` | `{ version }` | 200 | 409 |
| `POST /admin/blog/posts/:id/archive` | `{ version }` | 200 | 409 |
| `POST /admin/blog/posts/:id/cover` | `{ filename, contentType, size }` | 200 `{ uploadUrl, key }` | 400 (`file`) |

`AdminPost`: `{ id, slug, title, excerpt, bodyHtml, tags, coverKey, coverUrl, status, publishedAt, version, authorName, seoTitle,
seoDescription, createdAt, updatedAt }`. `status` is `draft | published | archived`. The UI shows "Scheduled" when `published` and
`publishedAt` is in the future.

Limits: title 3 to 140, excerpt up to 300, tags up to 5 of 2 to 30 characters, seoTitle up to 70, seoDescription up to 160, body
up to 200,000 characters.

### Public

| Route | Success | Errors |
|---|---|---|
| `GET /blog/posts?cursor=&tag=&limit=` (limit 1 to 20, default 10) | 200 `{ items: [PublicPostSummary], nextCursor }` | 400, 429 |
| `GET /blog/posts/:slug` | 200 `PublicPost` | 404 (same for every hidden state), 429 |
| `GET /blog/tags` | 200 `[ { tag, count } ]` | 429 |

`PublicPostSummary`: `{ slug, title, excerpt, coverUrl, tags, publishedAt, readingMinutes, authorName }`. `PublicPost` adds
`bodyHtml`, `seoTitle`, `seoDescription`. Nothing else is ever returned.

Reading minutes = ceil(words / 220), computed on write and stored.

## Data

Migration `0008_blog_posts.sql` (hand-written, idempotent), depends on `0007`:

```sql
CREATE TABLE IF NOT EXISTS blog_posts (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  slug text NOT NULL,
  title text NOT NULL,
  excerpt text NOT NULL DEFAULT '',
  body_html text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  cover_key text,
  status text NOT NULL DEFAULT 'draft',
  published_at timestamptz,
  first_published_at timestamptz,
  reading_minutes integer NOT NULL DEFAULT 1,
  seo_title text,
  seo_description text,
  version integer NOT NULL DEFAULT 1,
  author_user_id integer REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT blog_posts_status_chk CHECK (status IN ('draft','published','archived'))
);
CREATE UNIQUE INDEX IF NOT EXISTS blog_posts_slug_uq ON blog_posts (slug);
CREATE INDEX IF NOT EXISTS blog_posts_public_idx ON blog_posts (published_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS blog_posts_tags_idx ON blog_posts USING gin (tags);
```

`first_published_at` drives the slug lock. Additive and backward compatible: no existing table is touched.

## Frontend

Public (server components, no route group because the landing page lives at the app root, `revalidate = 60`):
- `src/app/blog/page.tsx`: list, tag filter chips, "Older posts" using the cursor. Empty and failure states.
- `src/app/blog/[slug]/page.tsx`: post, `generateMetadata` (title, description, canonical, OG, Twitter), JSON-LD, `notFound()` on 404.
- `src/app/blog/rss.xml/route.ts`, `src/app/sitemap.ts` entry.
- `src/components/blog/` card, post body (renders `bodyHtml` only), tag chips.
- `src/lib/blog.ts`: server fetch helpers on `NEXT_PUBLIC_API_URL`, returning `{ ok, data } | { ok: false }` (no throw).
- Footer link `/blog` now resolves.
- `next.config.ts`: the CDN host in `images.remotePatterns`; the CSP `img-src` gets the same host.

Admin (inside the `platform-admin-console` frame):
- `/admin/blog`: table (title, status, date, author), filters, "New post".
- `/admin/blog/[id]`: editor (Tiptap, same toolbar as the report form), title, slug (editable until first publish), excerpt with a
  300 counter, tags, cover with a progress bar, SEO fields with counters, Save (sends `version`), Publish, Schedule, Unpublish,
  Archive, Preview. Save state is shown truthfully; a 409 shows "This post changed since you opened it. Reload" and keeps the
  operator's text in the editor.
- `/admin/blog/[id]/preview`: the public layout plus the "Preview, not published" banner.
- `src/lib/admin/blog.ts`: calls returning `{ ok: true, data } | { ok: false, message, fieldErrors? }`. Mirrored types:
  `AdminPost`, `PublicPost`, `PublicPostSummary`, `BlogTag`.
- All user-facing strings avoid em dashes.

## Rejected

- Markdown with a renderer: a second format and a new dependency.
- A third-party CMS (Sanity, Ghost): a paid service and a new external provider, and the content leaves the product.
- Comments, likes and a newsletter: not asked for. Listed as later.
- A redirect table for old slugs: only needed if slugs may change, which D4 forbids.
- Revalidation webhooks: cross-service secret for a one minute gain.

## Order of work

1. `platform-admin-console` backend and frontend first (this change cannot be reached without it).
2. Migration `0008`, blog module, tests, public routes.
3. Admin screens, then public pages and metadata.
4. Browser pass: operator, Workspace Admin (403), signed-out visitor, hostile body.
5. Fresh-context review (untrusted rich text, upload, schema). Staging after approval.

## Acceptance checks

- AC1 A draft is invisible on every public route and answers the same 404 as a missing slug.
- AC2 A scheduled post appears at its time with no job running.
- AC3 A Workspace Admin gets 403 on every `/admin/blog` route.
- AC4 A saved body with a script, `onerror`, `javascript:` link or iframe is stored without them.
- AC5 A changed slug after first publish gives 409. A duplicate slug gives 409.
- AC6 A stale `version` gives 409 and the stored post is unchanged.
- AC7 Public responses contain exactly the documented fields, no id, no email.
- AC8 Unpublishing removes the post from the list, feed and sitemap within 60 seconds.
- AC9 A `.svg` or 6 MB cover is refused before any signed link exists.
- AC10 Each admin action writes one `blog.*` audit line.
- AC11 The post page head has canonical, OG, Twitter and one JSON-LD block, and the RSS feed validates.
- AC12 121 public reads in a minute from one IP gives 429.
- AC13 `/blog` shows "No posts yet" with an empty table and "Posts could not load" when the API is down.

## Open questions

- Q1 Who may write: platform admins only (default), or a separate "author" role later?
- Q2 Post categories beyond tags? Default: tags only.
- Q3 Do you want old-slug redirects? Default: no, slugs lock after publishing.
- Q4 Is `blog/` publicly readable through the CDN today? I have not checked the bucket policy. Default: I will not change infra;
  if it is not public, the cover URL is a signed link and public pages cache it for 5 minutes less than its expiry.
- Q5 Page URL: `/blog/<slug>` (default) or `/blog/<yyyy>/<slug>`?
