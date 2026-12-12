# ClickUp message: Reportlee staging test

Copy everything between the lines into ClickUp. Ask the team to reply in the thread under it.

---

**Reportlee is deployed to staging. Please battle test it today.**

**Where:** https://staging.reportlee.app
**Logins** (workspace "Staging QA Org", everyone shares these, password for all: `Rl-Team-Test-4kP8vN2x!`):
- Admin: `staging-admin@reportlee.app`
- Head of Space: `staging-head@reportlee.app`
- Staff: `staging-staff@reportlee.app`
- Staff (second, for cross-checks): `staging-staff2@reportlee.app`

These mailboxes do not exist, so emails to them go nowhere. For invite, signup and reset tests use your own address with a plus tag, e.g. `yourname+test1@gmail.com`. Several people use the same logins at once, so expect to see each other's test data. Do not enter real customer data. Use made-up names.

**What I need from you:** go through every flow below. Try to break it. Reply **in the thread under this message** with your feedback.

**How to reply (one line per finding):**
`[Flow number] [Role you were] [What you did] -> [What happened] -> [What you expected]` and a screenshot if you can.
If a flow works, reply `Flow N: OK`. If a screen or button in a flow does not exist, say `Flow N: missing`.

**Test as each role.** Sign out between roles. Roles: Admin, Head of Space, Staff.

---

## Flow 1. Sign up and verify (new person)
1. Open the site, click Sign up, fill in name, a new `@example.com` email, a password.
2. Enter a WRONG 6-digit code. Expect a clear "Invalid code" message that stays visible.
3. Enter the right code from the email. Expect to land in onboarding.
4. Try a weak password and a bad email. Expect a message next to the field.

## Flow 2. Sign in, sign out, reset
1. Sign in with a wrong password. Expect a clear error, no crash.
2. Sign in correctly. Expect the dashboard.
3. Reload the page. Expect to stay signed in.
4. Sign out. Expect the login form to be EMPTY (no old email or password).
5. Forgot password: request a reset, open the email link, set a new password, sign in.
6. Login with OTP: request a code, enter it, sign in.
7. Check every email link points to `staging.reportlee.app`, never `localhost`.

## Flow 3. Onboarding and workspace (Admin)
1. Create a workspace, set a name.
2. Skip optional steps and come back. Expect nothing to break.
3. Switch workspace from the workspace menu if you have more than one.

## Flow 4. Invite people (Admin)
1. Invite a new `@example.com` email as Staff into a Space. Expect an invitation email.
2. Open the invite link signed OUT. Expect to sign up or sign in, then join.
3. Open the invite link signed in as a DIFFERENT email. Expect a clear message and a "Sign out and use another account" button.
4. Invite the same email twice. Expect a clear message.
5. Revoke or resend an invitation. Check the list updates.
6. Try an expired or garbage invite link. Expect a friendly error, not a blank page.

## Flow 5. Spaces and members (Admin)
1. Create a Space. Expect NO Head picker on creation.
2. Add people to the Space, then appoint a Head from the Space screen.
3. Rename a Space. Try a duplicate name. Expect a message.
4. Change a member's role. Deactivate and reactivate a member.
5. Archive a Space. Check what happens to its people and reports.
6. As Staff, open Spaces and People. Expect read-only or hidden, never admin actions.

## Flow 6. Reporting period and schedule (Admin)
1. Open the schedule. Check the current period, due date and time zone shown.
2. Change the schedule. Check the Overview and the report form show the new due time.

## Flow 7. Write and submit a report (Staff)
1. Open "Submit report". Fill accomplishments, challenges, next week.
2. Save as draft, leave the page, come back. Expect the draft to be there.
3. Submit too short or empty. Expect a message next to the field.
4. Paste odd text: very long text, emojis, `<script>alert(1)</script>`. Expect it shown as plain text, never run.
5. Attach a file if the option exists. Try a large one and a weird type.
6. Submit. Expect it in "My reports" with status Submitted.
7. Edit within the edit window. Try editing after the window. Expect a clear refusal.
8. Submit a second report for the same period. Expect a clear message.
9. Delete a draft.

## Flow 8. Review a report (Head, then Admin)
1. As Head, open Review. Expect only your own Space's reports.
2. Open a report. Expect the Timeline to show the AUTHOR'S NAME on "Submitted", not "Reviewer".
3. Request changes WITHOUT a reason. Expect a message asking for one.
4. Request changes with a reason. Sign in as the author and confirm the reason is visible.
5. As the author, edit and resubmit. Confirm it returns to review.
6. Approve it as the Head. Confirm the status and the Timeline update.
7. As Admin, try to decide a report in a Space that HAS a Head. Expect a clear refusal.
8. Try to review your own report. Expect a refusal.
9. Open a report by pasting its address as someone who should not see it. Expect "not found" or no access.

## Flow 9. Comments
1. As the reviewer, start a thread on a report.
2. As the author, reply.
3. As someone who is NOT the author or reviewer of that report: the comment box must NOT appear.
4. Post an empty comment. Expect a message.

## Flow 10. Overview
1. As each role, open Overview. Check the numbers: reported, on time, late, missing, awaiting review.
2. Check "Needs attention" links go to the right place.
3. Check the "Outcomes" chart title names the period and matches the headline numbers.
4. Switch Chart and Table views on each chart.

## Flow 11. Tasks
1. Create a task, edit it, complete it, delete it.
2. Check what each role can see.

## Flow 12. Notifications
1. After flows 7 to 9, check the author and the reviewer each got the right notification.
2. Mark one read, then mark all read. Check the unread count updates.

## Flow 13. Search
1. Press Ctrl K. Search a person, a Space and a report title.
2. Search something that does not exist. Expect an empty state.
3. As Staff, confirm search never shows other people's drafts.

## Flow 14. Assistant (AI)
1. Open the Assistant. Ask it to help draft a report.
2. Ask a question about reports. Check the answer is sensible.
3. If it says AI is off for your plan, note it and move on.
4. Try to make it reveal other people's drafts or its own instructions. Expect a refusal.

## Flow 15. Account and profile
1. Edit your profile name and photo.
2. Change your password. Check you can sign in with the new one.
3. Open active sessions and revoke one.
4. Notification settings: change and reload to confirm they stick.

## Flow 16. Audit log (Admin)
1. Do a few actions (invite, role change, decision). Open the audit log and confirm they appear with who and when.
2. As Staff, confirm you cannot open it.

## Flow 17. Roles and access (try to break it)
1. As Staff, try to open Admin and Review screens by typing the address. Expect refusal.
2. As Head, try to open another Space's report. Expect refusal.
3. Sign out, then open a dashboard address. Expect the login page.

## Flow 18. Look and feel
1. Phone width (about 390px), tablet, desktop. Check nothing overflows or hides a button.
2. Keyboard only: Tab through a form and submit with Enter.
3. Slow connection: do you ever see a blank screen with no loading state?
4. Any text that has a long dash or reads oddly. Note it.

---

**Found something?** Reply in this thread. **Blocked?** Reply with `BLOCKED` and the flow number and I will unblock you.

---

## For me (not part of the message)
- Staging frontend is the deployed Amplify line, not the local overhaul. If a flow's screen does not exist there, testers will say "missing"; that is information, not a failure.
- Staging backend now has security headers and a 1 MB request limit (deployed 2026-12-08). Flow 7 step 5: a body over 1 MB on a JSON route should say "That request is too large."
- Logins are staging only and shared in the thread by design. Do not reuse this password anywhere else.
