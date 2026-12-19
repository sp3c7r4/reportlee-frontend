# blog-management

## Purpose

How a platform admin writes and publishes posts, and what the system keeps safe while they do.

## ADDED Requirements

### Requirement: Only operators manage posts

Every `/admin/blog` route MUST require the platform role (live check, per `platform-admin-shell`). A Workspace Admin MUST get 403.

#### Scenario: Not an operator

- **WHEN** a Workspace Admin calls `POST /admin/blog/posts`
- **THEN** the answer is 403 and no post is created

### Requirement: A post moves through draft, scheduled, published and archived

A new post MUST start as a draft and MUST NOT be visible publicly. Publishing sets `publishedAt` to now. Scheduling sets a future
`publishedAt`, and the post becomes visible when that time passes with no further action. Unpublishing returns it to draft.
Archiving hides it and keeps it.

#### Scenario: Draft is private

- **WHEN** a draft exists
- **THEN** `GET /blog/posts` and `GET /blog/posts/:slug` do not return it, and the slug answers 404

#### Scenario: Scheduled

- **WHEN** an operator schedules a post for tomorrow 09:00
- **THEN** it is not public now, and becomes public at 09:00 without any other action

#### Scenario: Publish needs the basics

- **WHEN** an operator publishes a post with no title, no body or no slug
- **THEN** the answer is 400 with a field error per missing item and the post stays a draft

### Requirement: Slugs are unique and stable

A slug MUST be lowercase letters, numbers and hyphens, 3 to 80 characters, and unique across all posts including archived ones.
It MUST be generated from the title and be editable until the first publish. After the first publish it MUST NOT change.

#### Scenario: Duplicate

- **WHEN** an operator saves a slug already used by another post
- **THEN** the answer is 409 on `slug` with "That address is taken"

#### Scenario: Locked after publish

- **WHEN** an operator changes the slug of a post that has been published before
- **THEN** the answer is 409 on `slug` with "This address cannot change after publishing"

### Requirement: The body is sanitized on write

The server MUST sanitize the body with an allowlist (headings, paragraphs, lists, bold, italic, links, block quotes, code, images from the
CDN) and MUST store only the sanitized result. Scripts, inline event handlers, `javascript:` links, iframes and forms MUST be
removed. External links MUST get `rel="noopener noreferrer"` and `target="_blank"`. The body MUST be 200,000 characters or fewer.

#### Scenario: Script in the body

- **WHEN** a body containing a script tag and an `onerror` attribute is saved
- **THEN** the stored body contains neither and the answer is 200

#### Scenario: Too long

- **WHEN** the body is over the limit
- **THEN** the answer is 400 on `body` and nothing is saved

### Requirement: Cover images go direct to the bucket

An operator MUST be able to attach a cover image by a signed upload. The server MUST accept only PNG, JPEG and WebP, 5 MB or
smaller, MUST place the file under `blog/<postId>/`, and MUST store the key, never a URL typed by the user.

#### Scenario: Wrong type

- **WHEN** an operator asks to upload a `.svg` or `.exe`
- **THEN** the answer is 400 on `file` and no signed link is issued

#### Scenario: Too large

- **WHEN** the declared size is over 5 MB
- **THEN** the answer is 400 on `file`

### Requirement: Every change is audited, and a delete is a soft one

Creating, updating, publishing, unpublishing, scheduling and archiving a post MUST write a platform audit line naming the
operator and the post. Deleting MUST archive. No route MUST remove a row.

#### Scenario: Audit

- **WHEN** an operator publishes a post
- **THEN** one `blog.published` line exists with that operator and post

### Requirement: An operator can preview a draft

An operator MUST be able to see a draft rendered as the public page will render it, at an `/admin` address, without making it
public.

#### Scenario: Preview

- **WHEN** an operator opens the preview of a draft
- **THEN** the page renders like the public post with a visible "Preview, not published" banner, and the public slug still answers 404

### Requirement: Two operators do not overwrite each other

An update MUST carry the version the editor loaded. If the stored version has moved on, the answer MUST be 409 and nothing is
saved, so a stale tab cannot erase another operator's work.

#### Scenario: Stale save

- **WHEN** operator A saves version 3 after operator B saved version 4
- **THEN** the answer is 409 "This post changed since you opened it" and the stored post is B's
