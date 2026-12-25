import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

const ARROW =
  "flex size-10 items-center justify-center rounded-full bg-ink text-white transition-opacity hover:opacity-85 disabled:opacity-25 dark:bg-white dark:text-[#212226]";

/** Previous and next as solid chevron buttons, around "page of pages". Pages count from 1. */
export function Pager({
  page,
  pages,
  onPage,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
        className={ARROW}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={20} strokeWidth={2.5} />
      </button>
      <span className="whitespace-nowrap text-center tabular-nums">
        {page} of {pages}
      </span>
      <button
        type="button"
        aria-label="Next page"
        disabled={page >= pages}
        onClick={() => onPage(page + 1)}
        className={ARROW}
      >
        <HugeiconsIcon icon={ArrowRight01Icon} size={20} strokeWidth={2.5} />
      </button>
    </div>
  );
}
