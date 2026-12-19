import type { Metadata } from "next";
import type { ReactNode } from "react";

/* @info - The operator area is its own route group and imports nothing from the dashboard
 * (scripts/admin-isolation.test.ts). Marked noindex here and by header in next.config.ts. */
export const metadata: Metadata = {
  title: "Console | Reportlee",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
