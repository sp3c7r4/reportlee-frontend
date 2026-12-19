import { type ReactNode, Suspense } from "react";
import { AdminShell } from "@/components/admin/admin-shell";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
