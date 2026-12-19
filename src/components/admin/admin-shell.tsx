"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { adminAuth, type Operator } from "@/lib/admin/auth";
import {
  adminApi,
  clearAdminSession,
  hasAdminSession,
} from "@/lib/admin/client";
import { cn } from "@/lib/utils";

const OperatorContext = createContext<Operator | null>(null);
export const useOperator = () => useContext(OperatorContext);

const NAV = [
  { href: "/admin/blog", label: "Blog" },
  { href: "/admin/operators", label: "Operators" },
  { href: "/admin/audit", label: "Audit log" },
] as const;

/**
 * The operator frame. It renders nothing of the console until the server has confirmed the person is an
 * operator, and any 401 sends them back to sign in. This is presentation: the API checks the role on every call.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [operator, setOperator] = useState<Operator | null>(null);

  useEffect(() => {
    let alive = true;
    const leave = () => {
      clearAdminSession();
      router.replace("/admin/login?ended=1");
    };
    adminApi.setUnauthorizedHandler(leave);
    if (!hasAdminSession()) {
      router.replace("/admin/login");
      return;
    }
    adminAuth.me().then((result) => {
      if (!alive) return;
      if (result.ok && result.data.operator) setOperator(result.data.operator);
      else leave();
    });
    return () => {
      alive = false;
    };
  }, [router]);

  if (!operator) {
    return (
      <div className="grid min-h-svh place-items-center text-[14px] text-ink/55">
        Checking your session
      </div>
    );
  }

  return (
    <OperatorContext.Provider value={operator}>
      <div className="flex min-h-svh bg-white text-ink">
        <aside className="hidden w-56 shrink-0 flex-col gap-1 border-hairline border-r p-4 md:flex">
          <p className="px-2 pb-3 font-medium text-[15px]">Reportlee console</p>
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-lg px-2.5 py-2 text-[14px] text-ink/70 hover:bg-surface-muted",
                path.startsWith(item.href) && "bg-surface-muted text-ink",
              )}
            >
              {item.label}
            </Link>
          ))}
          <span
            aria-disabled="true"
            className="rounded-lg px-2.5 py-2 text-[14px] text-ink/35"
          >
            Workspaces <span className="text-[11px]">Next</span>
          </span>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-3 border-hairline border-b px-5 py-3">
            <nav className="flex gap-3 md:hidden" aria-label="Console">
              {NAV.map((item) => (
                <Link key={item.href} href={item.href} className="text-[14px]">
                  {item.label}
                </Link>
              ))}
            </nav>
            <p className="ml-auto text-[13.5px] text-ink/60">{operator.name}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await adminAuth.logout();
                router.replace("/admin/login?ended=1");
              }}
            >
              Sign out
            </Button>
          </header>
          <main className="min-w-0 flex-1 p-5 md:p-8">{children}</main>
        </div>
      </div>
    </OperatorContext.Provider>
  );
}
