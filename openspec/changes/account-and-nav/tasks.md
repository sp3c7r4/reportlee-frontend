# Tasks

- [x] 1.1 FE My Space route (AC1)
- [x] 1.2 FE account menu item (AC2)
- [x] 1.3 FE Settings export buttons (AC3)
- [x] 1.4 FE Browser pass as Head (AC1, AC2); the Admin Settings screen not re-checked in a browser
- [ ] 2.1 Self-review

## Validation

- `npx tsc --noEmit`: exit 0. `biome check --write` on the touched files: clean (the now-unused `entitlement` import and variable removed).
- Browser, Head (qa-head@example.com): clicking My Space went to /dashboard/spaces/8 and showed "QA Team, Head of Space: Hana Qa". The account menu showed Notification preferences enabled (Profile "Soon", disabled); clicking it opened /dashboard/account/notifications. Before: /dashboard/space was a 404.
- Not exercised: a person with no Space; the Admin Settings screen after the change (code only).
