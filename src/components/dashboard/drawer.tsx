"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ConnectedRailSidebar } from "./rail/connected-rail-sidebar";
import { useShell } from "./shell-context";

/**
 * The sidebar on a narrow screen: the same rail sidebar as the desktop, in a sheet. One Menu control
 * opens it, in the header below the large breakpoint, which is exactly where the sidebar is gone.
 *
 * The sheet traps focus and closes on Escape on its own. Going to another page closes it too, so the
 * page underneath is not covered by a stale drawer.
 */
export function ShellDrawer({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { portalContainer } = useShell();
  const pathname = usePathname();

  /* @info - Close only when the page actually changed: `onOpenChange` is a new function each render, so
   * closing on every run of this effect shut the drawer the moment it opened. */
  const last = useRef(pathname);
  useEffect(() => {
    if (last.current === pathname) return;
    last.current = pathname;
    onOpenChange(false);
  }, [pathname, onOpenChange]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="left"
        container={portalContainer}
        showCloseButton={false}
        className="w-[92%] max-w-[376px] border-0 data-[side=left]:border-r-0 bg-transparent p-3 shadow-none"
      >
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <ConnectedRailSidebar inDrawer onDone={() => onOpenChange(false)} />
      </SheetContent>
    </Sheet>
  );
}
