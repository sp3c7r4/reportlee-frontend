import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { kanbanFont } from "@/components/tasks/kanban/kanban";
import { cn } from "@/lib/utils";

/** Header and page surface shared by the blog list and a post. Same look as the legal pages. */
export function BlogFrame({ children }: { children: ReactNode }) {
  return (
    <div
      className={cn(
        kanbanFont.className,
        "min-h-dvh bg-[#e4e7ed] p-3 text-[#111114] antialiased",
      )}
    >
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between rounded-2xl bg-white px-5">
        <Link href="/" aria-label="Reportlee home">
          <Logo />
        </Link>
        <nav aria-label="Site" className="flex items-center gap-2 text-[13px]">
          <Link
            href="/blog"
            className="rounded-xl px-3 py-2 hover:bg-[#f1f2f5]"
          >
            Blog
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-[34px] items-center rounded-[10px] bg-[#111114] px-3.5 text-white hover:bg-black"
          >
            Create account
          </Link>
        </nav>
      </header>
      <main className="mx-auto mt-3 w-full max-w-6xl rounded-3xl bg-white p-6 md:p-10">
        {children}
      </main>
    </div>
  );
}
