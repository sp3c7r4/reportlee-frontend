import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { kanbanFont } from "@/components/tasks/kanban/kanban";
import { cn } from "@/lib/utils";

export type LegalSection = {
  id: string;
  title: string;
  /** Plain paragraphs, in order. */
  paragraphs?: string[];
  /** A bulleted list that follows the paragraphs. */
  list?: string[];
  /** Paragraphs after the list. */
  after?: string[];
};

/**
 * A long document people have to be able to read, search and link into: a 70 character column,
 * numbered headings with stable anchors, and a contents list that stays beside the text on wide
 * screens. Nothing here is decorative; the structure is the design.
 */
export function LegalDocument({
  title,
  updated,
  intro,
  sections,
}: {
  title: string;
  updated: string;
  intro: string;
  sections: LegalSection[];
}) {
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
        <nav aria-label="Legal" className="flex items-center gap-2 text-[13px]">
          <Link
            href="/privacy"
            className="rounded-xl px-3 py-2 hover:bg-[#f1f2f5]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="rounded-xl px-3 py-2 hover:bg-[#f1f2f5]"
          >
            Terms
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-[34px] items-center rounded-[10px] bg-[#111114] px-3.5 text-white hover:bg-black"
          >
            Create account
          </Link>
        </nav>
      </header>

      <div className="mx-auto mt-3 grid w-full max-w-6xl gap-3 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
        <aside className="hidden lg:block">
          <nav
            aria-label="On this page"
            className="sticky top-3 rounded-3xl bg-white p-4"
          >
            <p className="px-2 pb-2 font-light text-[#6f7177] text-[12px]">
              On this page
            </p>
            <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block rounded-xl px-3 py-2 text-[13.5px] leading-[1.35] hover:bg-[#f1f2f5]"
                  >
                    <span className="tabular-nums opacity-50">
                      {index + 1}.
                    </span>{" "}
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0 rounded-3xl bg-white p-6 sm:p-10">
          <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em] sm:text-[44px]">
            {title}
          </h1>
          <p className="mt-3 font-light text-[#5b5d63] text-[14px]">
            Last updated <time dateTime="2026-12-01">{updated}</time>
          </p>
          <p className="mt-6 max-w-[70ch] text-[16px] leading-[1.75]">
            {intro}
          </p>

          <div className="mt-8 flex flex-col gap-3">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-4 rounded-2xl bg-[#f6f7f9] p-5 sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#5558f0] text-[14px] text-white tabular-nums"
                  >
                    {index + 1}
                  </span>
                  <h2 className="text-[20px] leading-[1.25] tracking-[-0.01em]">
                    {section.title}
                  </h2>
                </div>
                <div className="max-w-[70ch]">
                  {section.paragraphs?.map((text) => (
                    <p key={text} className="mt-4 text-[15px] leading-[1.75]">
                      {text}
                    </p>
                  ))}
                  {section.list ? (
                    <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-[15px] leading-[1.7] marker:text-[#5558f0]">
                      {section.list.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : null}
                  {section.after?.map((text) => (
                    <p key={text} className="mt-4 text-[15px] leading-[1.75]">
                      {text}
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <p className="mt-8 font-light text-[#5b5d63] text-[14px]">
            Questions about this document:{" "}
            <a
              href="mailto:hello@reportlee.app"
              className="underline underline-offset-4"
            >
              hello@reportlee.app
            </a>
          </p>
        </article>
      </div>
    </div>
  );
}
