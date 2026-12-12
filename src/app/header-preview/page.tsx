"use client";

import { useState } from "react";
import { FloatingHeader } from "@/components/dashboard/header/floating-header";
import { cn } from "@/lib/utils";

/**
 * A sign-in-free preview of the floating header, Admin and Staff, with a light/dark
 * switch. Sample data only. Delete this route once the header is signed off.
 */
export default function HeaderPreviewPage() {
  const [dark, setDark] = useState(false);

  return (
    <main
      className={cn(
        "min-h-dvh space-y-8 p-8 transition-colors",
        dark ? "dark bg-[#0c0d0f]" : "bg-[#cdd6e6]",
      )}
    >
      <div className="flex items-center gap-3">
        <span className="text-[#3d4658] text-[13px] dark:text-[#9aa0ad]">
          Floating header preview
        </span>
        <button
          type="button"
          onClick={() => setDark((value) => !value)}
          className="rounded-lg bg-white px-3 py-1.5 text-[#111114] text-[13px] dark:bg-[#212226] dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
      </div>

      <section>
        <p className="mb-2 text-[#3d4658] text-[13px] dark:text-[#9aa0ad]">
          Admin
        </p>
        <FloatingHeader
          workspaceName="Arthurite Integrated"
          pageLabel="Overview"
          canGoBack
          canGoForward={false}
          onOpenMenu={() => {}}
        />
      </section>

      <section>
        <p className="mb-2 text-[#3d4658] text-[13px] dark:text-[#9aa0ad]">
          Staff
        </p>
        <FloatingHeader
          workspaceName="Arthurite Integrated"
          pageLabel="Today"
          canGoBack
          canGoForward={false}
          onOpenMenu={() => {}}
          report={{
            dueLabel: "Report due in 3 days",
            done: 3,
            total: 5,
            href: "/dashboard/reports/new",
          }}
        />
      </section>
    </main>
  );
}
