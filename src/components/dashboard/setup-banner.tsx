"use client";

import { Alert02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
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
    <div className="mx-3 mt-3 flex flex-col gap-3 rounded-2xl bg-white p-3 pl-4 sm:flex-row sm:items-center sm:justify-between lg:ml-1.5 dark:bg-[#212226]">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#ffa500] text-[#111114]">
          <HugeiconsIcon
            icon={Alert02Icon}
            strokeWidth={2.4}
            className="size-4"
          />
        </span>
        <p className="text-[13.5px] text-[#111114] leading-snug dark:text-white">
          {state.reason}
        </p>
      </div>
      <Link
        href="/onboarding?step=spaces"
        className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-[#111114] px-4 text-[13px] text-white dark:bg-white dark:text-[#111114]"
      >
        Finish setting up
      </Link>
    </div>
  );
}
