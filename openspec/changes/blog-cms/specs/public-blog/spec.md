# public-blog

## Purpose

What a visitor can read at `/blog`, and what the site tells search engines and feed readers.

## ADDED Requirements

### Requirement: Published posts are readable by anyone

`GET /blog/posts` MUST return published posts whose `publishedAt` is not in the future, newest first, 10 per page with a cursor, with
no sign-in. `GET /blog/posts/:slug` MUST return one such post. Nothing else MUST be returned.

#### Scenario: The list

- **WHEN** a visitor opens `/blog`
- **THEN** they see cards (cover, title, excerpt, date, reading time, tags) for published posts, newest first, with "Older posts" when more exist

#### Scenario: One post

- **WHEN** a visitor opens `/blog/<slug>` of a published post
- **THEN** the page shows the title, date, author name, cover, body and tags

#### Scenario: Not found

- **WHEN** the slug belongs to a draft, a scheduled post, an archived post or nothing
- **THEN** the answer is the standard 404, the same for all four

### Requirement: Nothing private is exposed

Public answers MUST NOT include the post's id, status, version, the author's email or id, internal notes, audit data or the storage
key. The author MUST appear by display name only.

#### Scenario: Response shape

- **WHEN** the public list or post is fetched
- **THEN** the fields are exactly `slug`, `title`, `excerpt`, `coverUrl`, `bodyHtml`, `seoTitle` and `seoDescription` (post only), `tags`, `publishedAt`, `readingMinutes` and `authorName`

### Requirement: Tags

`GET /blog/tags` MUST list tags that have at least one published post, with counts. `/blog?tag=<tag>` MUST filter the list.

#### Scenario: Unused tag

- **WHEN** a tag exists only on drafts
- **THEN** it is not listed and `/blog?tag=<tag>` shows the empty state

### Requirement: Search and feed metadata

Each post page MUST have a title, a description, a canonical URL, Open Graph and Twitter tags using the cover, and Article JSON-LD.
`/blog/rss.xml` MUST be a valid RSS feed of the 20 newest published posts, and `/sitemap.xml` MUST list every published post.

#### Scenario: Metadata

- **WHEN** a post page is fetched
- **THEN** its head holds the canonical URL, `og:title`, `og:description`, `og:image` and one Article JSON-LD block

#### Scenario: Unpublished leaves the sitemap

- **WHEN** a post is unpublished
- **THEN** it disappears from the list, the feed and the sitemap within the cache window of 60 seconds

### Requirement: The body is rendered as untrusted

The page MUST render only the sanitized `bodyHtml` the API returned, MUST NOT concatenate any other user text into HTML, and images MUST load only from the configured CDN host.

#### Scenario: Hostile stored body

- **WHEN** a stored body somehow holds a script
- **THEN** the page's Content-Security-Policy blocks it from running, and the page still renders the rest

### Requirement: Public reads are cheap and limited

Public blog routes MUST be rate limited per IP, MUST answer with `Cache-Control: public, max-age=60, stale-while-revalidate=300`, and MUST NOT write to the database.

#### Scenario: Burst

- **WHEN** one IP sends more than 120 blog reads in a minute
- **THEN** further reads answer 429 with a wait time

### Requirement: Empty, loading and failure states

The list MUST show "No posts yet" when none are published. If the API is unreachable the page MUST show "Posts could not load" with a retry and MUST NOT show a broken layout.

#### Scenario: No posts

- **WHEN** nothing is published
- **THEN** the page shows "No posts yet" and no error
