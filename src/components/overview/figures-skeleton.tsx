/** The loading and error state both figure screens share. */
export function FiguresSkeleton({
  message,
  onRetry,
}: {
  message: string | null;
  onRetry: () => void;
}) {
  return (
    <div className="pt-3 pr-3 pb-3 pl-1.5">
      <div
        aria-busy="true"
        className="min-h-[calc(100dvh-4.25rem)] rounded-3xl bg-white p-8 dark:bg-[#212226]"
      >
        <div className="h-8 w-48 animate-pulse rounded bg-ink/10" />
        <div className="mt-3 h-4 w-72 animate-pulse rounded bg-ink/[0.06]" />
        {message ? (
          <p role="alert" className="mt-4 text-[13px] text-destructive">
            {message}{" "}
            <button type="button" onClick={onRetry} className="underline">
              Try again
            </button>
          </p>
        ) : null}
        <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-36 animate-pulse rounded-2xl bg-ink/[0.05]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
