"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { labelForPath } from "@/lib/nav";
import { reportProgressFor } from "@/lib/report-progress";
import { reportsApi } from "@/lib/reports";
import { useShell } from "../shell-context";
import { FloatingHeader, type ReportProgress } from "./floating-header";

/**
 * The floating header wired to the dashboard shell, as a drop-in for `TopBar`.
 *
 * - The breadcrumb uses the active Workspace and `labelForPath`, the same table the
 *   navigation uses, so page names stay in one place.
 * - Back and forward use the browser history. Forward is only enabled where the
 *   browser can tell there is somewhere to go (the Navigation API); elsewhere it stays
 *   greyed rather than offering a button that does nothing.
 * - The page's single action keeps working: the action slot is registered with the
 *   shell exactly as `TopBar` did, so `TopBarAction` needs no change.
 * - Staff and Heads of Space see their report in progress when they have an open draft, read from
 *   the same two calls the Overview uses. `report` overrides it. Admins never get it.
 */
export function ConnectedFloatingHeader({
  report: reportProp,
}: {
  report?: ReportProgress | null;
}) {
  const { membership, workspace, openDrawer, assignActionSlot } = useShell();
  const pathname = usePathname() ?? "/dashboard";
  const router = useRouter();
  const [nav, setNav] = useState({ back: true, forward: false });
  const [loaded, setLoaded] = useState<ReportProgress | null>(null);
  const isAuthor = membership.role !== "admin";

  useEffect(() => {
    if (!isAuthor || reportProp !== undefined) return;
    let live = true;
    void pathname; // Re-read after each navigation, so saving a draft shows up here.
    void (async () => {
      const period = await reportsApi.currentPeriod(workspace.id);
      if (!live || !period.ok) return setLoaded(null);
      const draft = await reportsApi.draft(period.data.id);
      if (!live) return;
      setLoaded(
        reportProgressFor({
          draft: draft.ok ? draft.data : null,
          period: period.data,
          now: new Date().toISOString(),
        }),
      );
    })();
    return () => {
      live = false;
    };
  }, [isAuthor, reportProp, workspace.id, pathname]);

  const report = isAuthor
    ? reportProp === undefined
      ? loaded
      : reportProp
    : null;

  useEffect(() => {
    // Re-read after every navigation; the pathname is what changes.
    if (!pathname) return;
    // The Navigation API is not in every browser or in the DOM types yet.
    const navigation = (
      window as Window & {
        navigation?: { canGoBack?: boolean; canGoForward?: boolean };
      }
    ).navigation;
    setNav({
      back: navigation?.canGoBack ?? window.history.length > 1,
      forward: navigation?.canGoForward ?? false,
    });
  }, [pathname]);

  return (
    <FloatingHeader
      workspaceName={workspace.name}
      pageLabel={labelForPath(membership.role, pathname) ?? "Dashboard"}
      canGoBack={nav.back}
      canGoForward={nav.forward}
      onBack={() => router.back()}
      onForward={() => router.forward()}
      onOpenMenu={openDrawer}
      /* @info - The form page is where Continue report leads, so it would only point at itself. */
      report={pathname === "/dashboard/reports/new" ? null : report}
      actionSlotRef={assignActionSlot}
      /* Only the Overview and My reports carry a Submit report that duplicates Continue report; other pages keep their action. */
      hideActionSlot={
        report !== null &&
        (pathname === "/dashboard" || pathname === "/dashboard/reports")
      }
    />
  );
}
