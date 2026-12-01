import assert from "node:assert/strict";
import { test } from "node:test";
import { memberCountLabel } from "../src/lib/frame.ts";
import { toInvitation } from "../src/lib/members.ts";
import { aiSwitch } from "../src/lib/settings.ts";

test("one member is not 'members'", () => {
  assert.equal(memberCountLabel(1), "1 member");
  assert.equal(memberCountLabel(0), "0 members");
  assert.equal(memberCountLabel(4), "4 members");
});

test("an invitation is expired when the server says so, not when a guess about seven days says so", () => {
  const base = {
    id: "1",
    email: "a@example.com",
    role: "staff" as const,
    space: null,
    spaceId: null,
    sentAt: "2020-01-01T00:00:00.000Z",
    invitedByMembershipId: "6",
  };
  assert.equal(toInvitation({ ...base, expired: false }).expired, false);
  assert.equal(toInvitation({ ...base, expired: true }).expired, true);
});

test("the assistant switch says plainly that the plan does not include it", () => {
  const off = aiSwitch({ plan: "starter", aiEnabled: true });
  assert.equal(off.allowed, false);
  assert.equal(off.reason, "Not on this plan.");
});
