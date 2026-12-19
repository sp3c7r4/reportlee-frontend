# Tasks

Depends on `platform-admin-console` tasks 1.1 to 1.4.

- [ ] 1.1 BE Migration `0008_blog_posts.sql` and the model; apply to local only
- [ ] 1.2 BE Sanitizer for post bodies with its allowlist and a test table of hostile inputs (AC4)
- [ ] 1.3 BE Admin service: create, update with `version`, slug rules and lock, publish, schedule, unpublish, archive, audit (AC5, AC6, AC10)
- [ ] 1.4 BE Cover signed upload with the type and size allowlist (AC9)
- [ ] 1.5 BE Public routes, cache header, rate limit, exact response shape (AC1, AC2, AC7, AC12)
- [ ] 1.6 BE Tests on the real test Postgres: guard, wrong role, hidden states, race on `version`, bad body
- [ ] 2.1 FE `src/lib/blog.ts` and `src/lib/admin/blog.ts` with `scripts/blog.test.ts` (shapes, never-throw, slug helper)
- [ ] 2.2 FE Admin list, editor, preview with all states (AC6, AC9)
- [ ] 2.3 FE Public list and post pages, metadata, JSON-LD, empty and failure states (AC11, AC13)
- [ ] 2.4 FE RSS route, sitemap, CDN host in `next.config.ts` and the CSP (AC8, AC11)
- [ ] 3.1 Browser pass: operator, Workspace Admin, signed-out visitor, hostile body, 200% zoom, console and network clean
- [ ] 4.1 Fresh-context review (untrusted rich text, file upload, schema)
- [ ] 5.1 Staging: apply `0008` after approval

## Validation

Not run. This is a spec.
