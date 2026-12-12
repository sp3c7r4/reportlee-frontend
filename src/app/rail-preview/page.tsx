"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  RailSidebar,
  type RailWorkspace,
} from "@/components/dashboard/rail/rail-sidebar";
import { cn } from "@/lib/utils";

/**
 * A sign-in-free preview of the rail sidebar, Admin and Staff side by side, with a
 * light/dark switch. It uses sample data only. Delete this route once the sidebar is
 * signed off; nothing else imports it.
 */

const WORKSPACES: RailWorkspace[] = [
  { id: "hq", name: "Arthurite Integrated", logoUrl: "/brand/arthurite.png" },
  { id: "gh", name: "Arthurite Ghana" },
  { id: "uk", name: "Arthurite UK" },
];

export default function RailPreviewPage() {
  const [dark, setDark] = useState(false);
  const [active, setActive] = useState("hq");
  const pathname = usePathname() ?? "";

  return (
    <main
      className={cn(
        "min-h-dvh p-8 transition-colors",
        dark ? "dark bg-[#0c0d0f]" : "bg-[#cdd6e6]",
      )}
    >
      <div className="mb-6 flex items-center gap-3">
        <span
          className={cn(
            "text-[13px]",
            dark ? "text-[#9aa0ad]" : "text-[#3d4658]",
          )}
        >
          Rail sidebar preview
        </span>
        <button
          type="button"
          onClick={() => setDark((value) => !value)}
          className="rounded-lg bg-white px-3 py-1.5 text-[13px] text-[#111114] dark:bg-[#212226] dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
      </div>

      <div className="flex flex-wrap gap-8">
        <figure className="m-0">
          <figcaption className="mb-2 text-[13px] text-[#3d4658] dark:text-[#9aa0ad]">
            Admin
          </figcaption>
          <RailSidebar
            className="h-[864px] w-[352px]"
            memberRole="admin"
            roleLabel="Workspace Admin"
            workspaces={WORKSPACES}
            activeWorkspaceId={active}
            onSelectWorkspace={setActive}
            context="Lagos HQ"
            user={{ name: "Amaka Okafor" }}
            pathname={pathname.replace("/rail-preview", "/dashboard")}
            counts={{ review: 12, notifications: 3 }}
          />
        </figure>

        <figure className="m-0">
          <figcaption className="mb-2 text-[13px] text-[#3d4658] dark:text-[#9aa0ad]">
            Staff
          </figcaption>
          <RailSidebar
            className="h-[864px] w-[352px]"
            memberRole="staff"
            roleLabel="Staff"
            workspaces={WORKSPACES}
            activeWorkspaceId={active}
            onSelectWorkspace={setActive}
            context="Lagos HQ"
            user={{ name: "Tunde Bakare" }}
            pathname="/dashboard"
            counts={{ tasks: 4, notifications: 3 }}
            nextDue={{
              title: "Report due in 3 days",
              when: "Fri 12 Dec, 17:00",
              done: 3,
              total: 5,
            }}
          />
        </figure>

        <figure className="m-0">
          <figcaption className="mb-2 text-[13px] text-[#3d4658] dark:text-[#9aa0ad]">
            Collapsed
          </figcaption>
          <RailSidebar
            className="h-[864px]"
            collapsed
            memberRole="admin"
            roleLabel="Workspace Admin"
            workspaces={WORKSPACES}
            activeWorkspaceId={active}
            onSelectWorkspace={setActive}
            user={{ name: "Amaka Okafor" }}
            pathname="/dashboard"
          />
        </figure>
      </div>
    </main>
  );
}
