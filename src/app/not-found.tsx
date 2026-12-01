import Link from "next/link";

/**
 * @info - The page for an address that does not exist: the brand, one sentence, and the two ways
 * back. The framework's bare 404 had neither.
 */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-4 px-6 py-16">
      <p className="text-[13px] text-ink/50">Error 404</p>
      <h1 className="font-bold text-[28px] text-ink tracking-[-0.03em]">
        This page does not exist
      </h1>
      <p className="text-[14px] text-ink/60 leading-[1.6]">
        The address may be wrong, or the page may have moved.
      </p>
      <div className="flex gap-2">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-[13px] text-surface"
        >
          Go to the home page
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center rounded-xl border border-hairline px-4 text-[13px] text-ink"
        >
          Open the dashboard
        </Link>
      </div>
    </main>
  );
}
