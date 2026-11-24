"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  members as membersApi,
  toRosterMember,
  toSpaceSummary,
} from "@/lib/members";
import { setupState } from "@/lib/people";
import { useShell } from "./shell-context";

/**
 * A Workspace that is still being set up says so, once, to the only person who can
 * finish it. Tidy, not a rule: the server decides what an unfinished Workspace may do.
 *
 * The two figures come from the API, and only for an Admin: a Staff member and a Head
 * have nothing to finish, so they cost no request.
 */
export function SetupBanner() {
  const { membership, workspace } = useShell();
  const [state, setState] = useState<ReturnType<typeof setupState> | null>(
    null,
  );
  const isAdmin = membership.role === "admin";

  useEffect(() => {
    if (!isAdmin) return;
    let live = true;
    void (async () => {
      const [spaces, roster] = await Promise.all([
        membersApi.listSpaces(workspace.id),
        membersApi.listMembers(workspace.id),
      ]);
      if (!live || !spaces.ok || !roster.ok) return;
      setState(
        setupState({
          spaces: spaces.data.map(toSpaceSummary),
          admins: roster.data
            .map(toRosterMember)
            .filter((member) => member.role === "admin" && member.active)
            .length,
          invitations: 0,
        }),
      );
    })();
    return () => {
      live = false;
    };
  }, [isAdmin, workspace.id]);

  /* Nothing is claimed until both calls answer: no banner is better than a wrong one. */
  if (!isAdmin || !state || state.finished || !state.reason) return null;

  return (
    <div className="border-hairline border-b bg-warning/10 px-4 py-2 text-[12.5px] text-ink">
      {state.reason}{" "}
      <Link href="/onboarding?step=spaces" className="font-medium underline">
        Finish setting up
      </Link>
      .
    </div>
  );
}
