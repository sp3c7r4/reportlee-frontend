"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Monogram } from "@/components/brand/monogram";
import { Wordmark } from "@/components/brand/wordmark";
import { ROLE_LABEL } from "@/data/viewer";
import { notificationsApi } from "@/lib/notifications";
import { CreateWorkspaceDialog } from "../create-workspace-dialog";
import { useShell } from "../shell-context";
import { SidebarFooter } from "../sidebar-footer";
import type { BadgeKey } from "./rail-nav";
import { type NextDue, RailSidebar, type RailWorkspace } from "./rail-sidebar";

/**
 * The rail sidebar wired to the dashboard shell.
 *
 * Everything it shows comes from `useShell()`: the Memberships become the rail, the
 * active Membership picks the role's navigation, and `openSearch` opens the existing
 * Ctrl K overlay. Light and dark follow the shell's `.dark` class, so the theme toggle
 * in Settings and the account menu keeps working without changes here.
 *
 * Badge counts and the staff "Next due" card take optional props, because the shell
 * does not load those numbers yet. Pass them from wherever the app fetches them.
 */
export function ConnectedRailSidebar({
  counts,
  nextDue,
  inDrawer = false,
  onDone,
}: {
  counts?: Partial<Record<BadgeKey, number>>;
  nextDue?: NextDue | null;
  /** On a phone or tablet the same sidebar sits in the drawer: always open, no collapse dot. */
  inDrawer?: boolean;
  /** Called after a choice that leaves the drawer behind (Search, another Workspace). */
  onDone?: () => void;
}) {
  const {
    user,
    membership,
    memberships,
    workspaceFor,
    selectMembership,
    workspace,
    openSearch,
    collapsed,
    toggleCollapsed,
  } = useShell();
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [modifier, setModifier] = useState("Ctrl");
  const [unread, setUnread] = useState(0);

  /* @info - The one count the app already has an API for (the bell reads the same call). Review and task
   * counts have no cheap API yet, so they stay hidden rather than invented. A failed call shows no badge. */
  useEffect(() => {
    let alive = true;
    void pathname;
    void notificationsApi.unread().then((result) => {
      if (alive) setUnread(result.ok ? result.data : 0);
    });
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    const uaData = (
      navigator as Navigator & { userAgentData?: { platform?: string } }
    ).userAgentData;
    const platform =
      uaData?.platform ?? navigator.platform ?? navigator.userAgent;
    setModifier(/mac|iphone|ipad|ipod/i.test(platform) ? "⌘" : "Ctrl");
  }, []);

  // One rail entry per Membership; the Workspace supplies the name and the logo.
  const workspaces: RailWorkspace[] = useMemo(
    () =>
      memberships.map((m) => {
        const ws = workspaceFor(m) as typeof workspace & { logoUrl?: string };
        return { id: m.id, name: ws.name, logoUrl: ws.logoUrl };
      }),
    [memberships, workspaceFor],
  );

  return (
    <>
      <RailSidebar
        memberRole={membership.role}
        roleLabel={ROLE_LABEL[membership.role]}
        workspaces={workspaces}
        activeWorkspaceId={membership.id}
        onSelectWorkspace={(id) => {
          if (id !== membership.id) selectMembership(id);
          onDone?.();
        }}
        onAddWorkspace={() => setCreating(true)}
        context={membership.space}
        user={{ name: user.name }}
        onOpenAccount={() => router.push("/dashboard/settings/notifications")}
        pathname={pathname}
        counts={{ notifications: unread, ...counts }}
        aiFeatures={workspace.aiFeatures}
        onSearch={() => {
          openSearch();
          onDone?.();
        }}
        searchHint={`${modifier} K`}
        nextDue={membership.role === "admin" ? null : nextDue}
        collapsed={inDrawer ? false : collapsed}
        onToggleCollapsed={inDrawer ? undefined : toggleCollapsed}
        /* The app's own account menu: it owns the theme switch and Sign out, which the rail has no other home for. */
        account={<SidebarFooter collapsed />}
        brand={
          <span className="inline-flex items-center gap-[3px]">
            <Monogram className="size-6" />
            <Wordmark className="text-[26px] text-ink" />
          </span>
        }
        className="h-full"
      />
      <CreateWorkspaceDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
