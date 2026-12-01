import Link from "next/link";
import type { ReactNode } from "react";

/**
 * @info - A stand-in for a legal document that has not been supplied. It says so plainly and
 * names where to ask, rather than inventing terms. Replace the `children` with the real text
 * when it exists; the pages, the footer and the sign-up line already point here.
 */
export function LegalPage({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col gap-6 px-6 py-16">
      <Link
        href="/"
        className="text-[13px] text-ink/60 underline underline-offset-4"
      >
        Back to Reportlee
      </Link>
      <h1 className="font-bold text-[32px] text-ink tracking-[-0.03em]">
        {title}
      </h1>
      {children ?? (
        <p className="text-[15px] text-ink/70 leading-[1.7]">
          The full text of this document is being finalised and has not been
          published yet. If you need it before you sign up, write to{" "}
          <a
            href="mailto:hello@reportlee.app"
            className="underline underline-offset-4"
          >
            hello@reportlee.app
          </a>{" "}
          and we will send it.
        </p>
      )}
    </main>
  );
}
