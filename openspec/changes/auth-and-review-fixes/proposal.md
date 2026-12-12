# Auth and review screen fixes

## Why

The local end to end test found six defects in screens that people use every day. None is a data or permission bug, but each
one makes the product look unfinished or leaks a little:

1. After **Sign out** the login form still holds the previous person's email and password (11 masked characters). On a
   shared computer the next person can press Sign in.
2. A **wrong verification code** turns the boxes red and says nothing. A screen reader user or a colour-blind user gets no
   explanation, and nobody learns whether the code was wrong, expired or throttled.
3. The Report **Timeline** names every other person "Reviewer", including the author's own submission when a Head reads it.
4. When an **invitation is for another address**, the screen says "This invitation did not work" and offers only "Go to the
   dashboard". The person is stuck signed in as the wrong account.
5. The Overview headline says 0 awaiting review while the **Outcomes by Space chart** shows 1 pending and 1 changes
   requested. The chart counts every period, the headline counts the current one.
6. In **Create space**, the Head dropdown offers a person who already heads another Space, and a plain Staff member.

## What changes

- The login form is empty after sign out, and sign out clears all screen state.
- A failed code shows a message the reader announces, with the reason from the server and what to do next.
- The Timeline shows real names: the author on submit, the reviewer on a decision, "You" for the viewer.
- A failed invitation offers "Sign out and use another account" and "Go to the dashboard".
- The Outcomes chart and the headline use the same period, and the chart says which one.
- The Head picker lists only people who can be a Head of that Space and are not already Head of another.

## Capabilities

### New Capabilities
- `auth-screens`: what sign in, verification and invitation screens must show after a failure or a sign out.
- `review-screens`: what the Report Timeline, the Overview charts and the Space form must show.

### Modified Capabilities
- None.

## Impact

- **Frontend only:** `src/components/dashboard/sidebar-footer.tsx`, `src/components/auth/*`, `src/components/invite/invite-accept.tsx`,
  `src/lib/report-view.ts`, `src/components/reports/report-view.tsx`, `src/lib/overview.ts`, the Overview chart
  component, `src/components/people/*` (Space form).
- **Backend:** none, with one possible exception: the Timeline needs the actor's name on each event. If the Report answer
  does not carry it, add `actorName` to events. That is an additive field and a decision for this change (D4).
- **Touches the auth screens but no auth logic.** The files named in AGENTS.md as "still stops me" (`auth.ts`,
  `auth-simulator.ts`, `session.ts`, `cookies.ts`, `otp.ts`) are not edited. If the fix for item 2 needs `otp.ts`, stop and ask.
- No migration, no new dependency, no money.
