import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The one container the data screens share: a hairline border and no shadow, so a panel is a
 * region of the page and not a card floating above it. The header holds the title, one
 * sentence of what the figures mean, and the panel's own controls.
 */
export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  bare,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  /** A region of a larger board: no border, radius or fill of its own. */
  bare?: boolean;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col",
        !bare && "rounded-xl border border-hairline bg-surface-alt",
        className,
      )}
    >
      <header
        className={cn(
          "flex items-center justify-between gap-3 border-hairline border-b",
          bare ? "min-h-11 px-5 py-1.5" : "flex-wrap items-start px-4 py-3.5",
        )}
      >
        <div className="min-w-0">
          <h2
            className={cn(
              "font-bold text-ink",
              bare ? "text-[13px]" : "text-[14px]",
            )}
          >
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-[12.5px] text-ink/55 leading-[1.5]">
              {description}
            </p>
          ) : null}
        </div>
        {actions}
      </header>
      <div
        className={cn(
          "min-h-0 flex-1",
          bare ? "px-5 py-4" : "p-4",
          bodyClassName,
        )}
      >
        {children}
      </div>
    </section>
  );
}

/** The sentence under an empty panel: what is missing, and the one next step if there is one. */
export function PanelEmpty({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-4 py-10 text-center">
      <p className="font-medium text-[14px] text-ink">{title}</p>
      {body ? (
        <p className="max-w-[44ch] text-[12.5px] text-ink/55 leading-[1.6]">
          {body}
        </p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
