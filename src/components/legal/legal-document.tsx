import Link from "next/link";
import { Logo } from "@/components/brand/logo";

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
    <div className="min-h-dvh bg-surface">
      <header className="border-hairline border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
          <Link href="/" aria-label="Reportlee home">
            <Logo />
          </Link>
          <nav
            aria-label="Legal"
            className="flex items-center gap-5 text-[13px]"
          >
            <Link href="/privacy" className="text-ink/70 hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="text-ink/70 hover:text-ink">
              Terms
            </Link>
            <Link
              href="/signup"
              className="inline-flex h-9 items-center rounded-xl bg-ink px-4 font-medium text-surface hover:bg-ink/85"
            >
              Create account
            </Link>
          </nav>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-14 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16 lg:py-20">
        <aside className="hidden lg:block">
          <nav aria-label="On this page" className="sticky top-8">
            <p className="font-medium text-[12px] text-ink/50">On this page</p>
            <ol className="mt-3 flex flex-col gap-1 border-hairline border-l">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="-ml-px block border-transparent border-l py-1 pl-3 text-[13px] text-ink/60 leading-[1.4] hover:border-ink hover:text-ink"
                  >
                    <span className="tabular-nums">{index + 1}.</span>{" "}
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0 max-w-[70ch]">
          <h1 className="font-bold text-[36px] text-ink leading-[1.1] tracking-[-0.03em] sm:text-[44px]">
            {title}
          </h1>
          <p className="mt-3 text-[13px] text-ink/50">
            Last updated <time dateTime="2026-12-01">{updated}</time>
          </p>
          <p className="mt-8 text-[16px] text-ink/80 leading-[1.75]">{intro}</p>

          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              className="mt-12 scroll-mt-8"
            >
              <h2 className="font-bold text-[22px] text-ink leading-[1.25] tracking-[-0.02em]">
                <span className="mr-2 text-ink/35 tabular-nums">
                  {index + 1}.
                </span>
                {section.title}
              </h2>
              {section.paragraphs?.map((text) => (
                <p
                  key={text}
                  className="mt-4 text-[15px] text-ink/75 leading-[1.75]"
                >
                  {text}
                </p>
              ))}
              {section.list ? (
                <ul className="mt-4 flex list-disc flex-col gap-2 pl-5 text-[15px] text-ink/75 leading-[1.7] marker:text-ink/30">
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
              {section.after?.map((text) => (
                <p
                  key={text}
                  className="mt-4 text-[15px] text-ink/75 leading-[1.75]"
                >
                  {text}
                </p>
              ))}
            </section>
          ))}

          <p className="mt-16 border-hairline border-t pt-6 text-[13px] text-ink/50">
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
