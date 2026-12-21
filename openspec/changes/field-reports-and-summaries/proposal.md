## Why

Field teams file reports from site with photos and short videos, and management wants a short digest of each day, week and month
with the blockers on top, without reading every report. Reportlee has the report form, attachments, location capture and an
assistant behind a plan gate, but attachments are documents and images only, report photos are shown without their own time and
place, and there is no digest.

## What changes

- Daily reports: no change to the report form. `daily` is already a supported cadence, and this change adds the checks and a test.
- Video attachments (MP4, WebM, QuickTime) up to 100 MB, uploaded straight to the bucket.
- Photo time and GPS read from the photo's own metadata on the server, shown beside the file as "reported by the photo", with a
  flag when it disagrees with the report.
- A summary per closed reporting period, and a month rollup, for each Space and for the Workspace. The blockers list is built from
  the reports' Challenges text, quoted and attributed. The prose is written by the assistant when the plan and the Workspace AI
  switch allow it. Without AI the summary still has counts, missing people and blockers.

## Capabilities

### New Capabilities

- `field-media`: video attachments, photo metadata, and what is shown and flagged.
- `period-summaries`: when a summary is made, what it contains, who can read it, and what happens with AI off.

### Modified Capabilities

None.

## Impact

- BE: attachment type allowlist and presign folder `videos`, a `media-meta` queue and worker, a `summaries` queue and worker,
  `src/modules/summary/`, migration `0010_period_summaries.sql`, a new notification preference key `summary`.
- FE: report attachment list shows time and place and flags, video tile, summary cards on Home and a `/dashboard/summaries` page.
- New dependency: `exifr` (reads EXIF time and GPS, about 30 KB, no dependencies of its own, browser and Node). Without it we
  would write a binary parser by hand, which is the bigger risk. Needs your approval.
- Sends report text to the AI provider (see `cloudflare-ai-provider` and the privacy page): needs your approval and a
  fresh-context review. Depends on `cloudflare-ai-provider` for the provider seam.
- Production is not touched until you say "go prod".
