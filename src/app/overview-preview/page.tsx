"use client";

import { useState } from "react";
import { AdminOverview } from "@/components/dashboard/overview/admin-overview";
import { SAMPLE_OVERVIEW } from "@/components/dashboard/overview/overview-data";
import { cn } from "@/lib/utils";

/**
 * A sign-in-free preview of the Admin overview with a light/dark switch. Sample data
 * only. Delete this route once the overview is signed off; nothing else imports it.
 */
export default function OverviewPreviewPage() {
  const [dark, setDark] = useState(false);

  return (
    <main
      className={cn(
        "min-h-dvh p-8 transition-colors",
        dark ? "dark bg-[#0c0d0f]" : "bg-[#cdd6e6]",
      )}
    >
      <div className="mb-6 flex items-center gap-3">
        <span className="text-[#3d4658] text-[13px] dark:text-[#9aa0ad]">
          Admin overview preview
        </span>
        <button
          type="button"
          onClick={() => setDark((value) => !value)}
          className="rounded-lg bg-white px-3 py-1.5 text-[#111114] text-[13px] dark:bg-[#212226] dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
      </div>
      <AdminOverview
        data={SAMPLE_OVERVIEW}
        className="mx-auto max-w-[1040px]"
      />
    </main>
  );
}
