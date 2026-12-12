# Design

## Decisions

| # | Decision | Why |
|---|---|---|
| D1 | Sign out ends with a full page navigation to `/login` (`window.location.assign`), not a client route change | The old values survive because Next keeps the previous page's React state alive for instant navigation (Cache Components). A full load discards every form, cache and draft in memory. The local clear in `clearReportStateFor` stays |
| D2 | The login fields also get `autoComplete="off"` for the password after sign out only if D1 is not enough | Browser autofill is the user's own password manager and must not be fought. Prefer D1 |
| D3 | The OTP message is an element with `role="alert"` and `id`, linked by `aria-describedby`, and text comes from the server's reason | Today only a border class changes (`otp-input.tsx` `invalid`). The reason strings live in one table so they are tested |
| D4 | Timeline names come from the server per event: `actorName` added to each event in the Report answer | The viewer cannot know a stranger's name from a membership id. `report-view.ts` line 171 maps every non-viewer to "Reviewer". Additive field. If the Report answer already carries it under another key, use that |
| D5 | The headline and the Outcomes by Space chart read the same `periodId` | `outcomesBySpace(rows)` takes all rows. Filter by the current period before it runs, and keep `outcomesByPeriod` for history |
| D6 | The Head picker filter runs on the client for display and on the server for the rule | The server already knows who heads which Space. The list is only a convenience. The server is the check |
| D7 | The invite failure screen reuses the existing sign out | One sign out path. After it, `rememberInvite` already stores the token, so sign in returns to the invite |

## Backend

One additive item: `GET /reports/:id` events gain `actorName` (string or null, null for a deleted account). Guards unchanged
(`jwt.validateToken`, `requireCaller`, `ReportAccess`). Status codes unchanged. A client that ignores the field keeps
working. If a decision is needed on the Space Head rule, the existing `POST` and `PATCH /workspaces/:wsId/spaces` already
refuse an invalid Head, and this change adds tests for it. No migration.

Event JSON the frontend receives:

```json
{ "kind": "submitted", "actorMembershipId": "7", "actorName": "Sam Qa", "createdAt": "2026-12-08T10:21:38.000Z" }
```

## Data

No table, column, enum or index change. No migration.

## Frontend

| Bug | File | Change |
|---|---|---|
| Sign out form | `sidebar-footer.tsx` | End `signOut()` with `window.location.assign("/login")` after the server call and local clear |
| OTP message | `otp-input.tsx`, the verify screen | Message element, `aria-describedby`, clear boxes and focus the first one. Reason table in `src/lib/otp-messages.ts` (new, plain, tested). Does not edit `src/lib/otp.ts` |
| Timeline | `src/lib/report-view.ts`, `report-view.tsx` | `actorLabel(event, viewerMembershipId)` returns "You", the name, or "Former member" |
| Invite failure | `invite-accept.tsx` | Add the sign out and switch action to the `failed` state |
| Overview | `src/lib/overview.ts`, the Overview component | Filter to the current period, title names it |
| Head picker | `src/components/people/*` (Space form) | Filter candidates, show each one's Space, add the promotion note |

- States: no new screens. Every changed screen keeps loading, empty and error states.
- Types: event type in `src/lib/reports.ts` gains `actorName`. Search for every copy.
- Tests in `scripts/`: `actorLabel`, the OTP reason table, `outcomesBySpace` for one period, the Head candidate filter.
- Copy has no em dashes.

## Rejected

- Hiding the saved password with CSS: the value would still be in memory.
- Resetting the form on a timer: unreliable and hides the cause.
- Showing "Reviewer" only when the actor has a reviewer role: the name is the useful fact.

## Order of work

Backend `actorName` (small, with a test), then the frontend fixes one by one, each with its test. All screens, no migration.

## Acceptance checks

- AC1 After sign out, the login fields are empty, and Back does not refill them.
- AC2 A wrong code, an expired code, a throttled code and a network failure each show their message and it is announced.
- AC3 The error boxes carry `aria-invalid` and `aria-describedby`, checked in the accessibility snapshot.
- AC4 A Head reading Sam's Report sees "Submitted by Sam Qa", and Sam sees "You".
- AC5 The headline, the Outcomes by Space chart and its table show the same numbers for the same period.
- AC6 The Head picker omits a person who already heads a Space and shows each person's Space.
- AC7 An invitation for another address offers "Sign out and use another account", and after signing in with the right
  address the person lands on the invitation again.
- AC8 `scripts/*.test.ts` all pass, `tsc` is clean.
