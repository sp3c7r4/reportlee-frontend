## Why

Reportlee has no place to publish. The footer links to `/blog` and it is a 404, and the product has nowhere to post news,
guides and release notes. The operator area from `platform-admin-console` is where this is written, and the marketing site is
where it is read. This is also the first real screen inside that area.

## What changes

- Operators write, preview, schedule, publish, unpublish and archive posts at `/admin/blog`. A rich-text editor (the Tiptap
  already in the app), a cover image uploaded straight to the bucket, tags, an excerpt and SEO fields.
- The public site gains `/blog` (list, paged, by tag), `/blog/[slug]` (the post), `/blog/rss.xml` and a sitemap entry. The
  footer link starts working.
- Public API: `GET /blog/posts`, `GET /blog/posts/:slug`, `GET /blog/tags`, with no sign-in, read only, published posts only.
- Post bodies are sanitized on the server when written and again are never trusted when rendered.

## Capabilities

### New Capabilities

- `blog-management`: what an operator can do to a post, the states a post moves through, slugs, and the audit trail.
- `public-blog`: what a visitor sees, what is never exposed, and the metadata search engines and feed readers get.

### Modified Capabilities

None.

## Impact

- BE: new `src/modules/blog/` (public and admin routers), migration `0008_blog_posts.sql`, cover upload route under `/admin/blog`.
- FE: `src/app/blog/` pages (public), `src/app/(admin)/admin/blog/` screens, `src/lib/blog.ts`, `src/lib/admin/blog.ts`,
  the footer link. `next.config.ts` adds the CDN host to `images.remotePatterns` and the CSP `img-src`.
- Adds a table and public unauthenticated routes: needs your approval and a fresh-context review (untrusted rich text, file
  upload, schema). Depends on `platform-admin-console`. No new dependency (Tiptap and `sanitize-html` are already installed).
- Production is not touched until you say "go prod".
