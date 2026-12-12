"use client";

import {
  CheckmarkCircle02Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRef, useState } from "react";
import { Mosaic } from "@/components/brand/mosaic";
import { Button } from "@/components/ui/button";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** Rounded-square mark that sits inline with the headline. */
function InlineMark({
  icon,
  className = "",
}: {
  icon: typeof SparklesIcon;
  className?: string;
}) {
  return (
    <span
      className={`mx-[0.12em] inline-grid size-[0.86em] translate-y-[0.06em] place-items-center rounded-[0.26em] bg-brand align-middle sm:size-[0.9em] ${className}`}
    >
      <HugeiconsIcon
        icon={icon}
        strokeWidth={2.4}
        className="size-[0.46em] text-white"
      />
    </span>
  );
}

/** Hand-drawn swoosh that marks the headline's key word. */
function KeywordUnderline() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 16"
      className="absolute top-full left-[-3%] w-[106%] overflow-visible text-brand"
    >
      <path
        data-hero-swoosh
        d="M3 11.2C41 3.2 86 2.4 128 6.4c25 2.4 47 2.6 69-0.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  /* @info - A teaser only: off by default, and nothing is saved. Real AI control lives in the Workspace settings. */
  const [ai, setAi] = useState(false);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });

        /* 1. the report grid assembles itself */
        timeline.fromTo(
          "[data-mosaic-tile]",
          { opacity: 0, scale: 0.92, transformOrigin: "50% 50%" },
          {
            opacity: 1,
            scale: 1,
            duration: 0.62,
            stagger: { each: 0.011, from: "random" },
          },
          0,
        );

        /* 2. the badge, then the headline rising out of its lines */
        timeline.fromTo(
          "[data-hero-badge]",
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6 },
          0.06,
        );
        timeline.fromTo(
          "[data-hero-line]",
          { yPercent: 110 },
          { yPercent: 0, duration: 0.95, stagger: 0.09 },
          0.2,
        );

        /* 3. the swoosh draws under the keyword */
        const swoosh = ref.current?.querySelector("[data-hero-swoosh]");
        if (swoosh instanceof SVGPathElement) {
          const length = swoosh.getTotalLength();
          timeline.fromTo(
            swoosh,
            { strokeDasharray: length, strokeDashoffset: length },
            { strokeDashoffset: 0, duration: 0.65, ease: "power2.inOut" },
            0.78,
          );
        }

        /* 4. subcopy and actions */
        timeline.fromTo(
          "[data-hero-rest]",
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.62, stagger: 0.07 },
          0.88,
        );

        /* 5. the grid keeps drifting as the page scrolls away */
        gsap.to("[data-mosaic-tile]", {
          y: -22,
          ease: "none",
          scrollTrigger: {
            trigger: ref.current,
            start: "top top",
            end: "bottom top",
            scrub: 0.6,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: ref },
  );

  return (
    <section
      ref={ref}
      id="home"
      className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-5 pt-28 pb-14 sm:px-6 sm:pb-20"
    >
      {/* @info - Phones are portrait: the wide grid would shrink to specks, so they get a tall grid cropped to the screen, a little stronger. */}
      <Mosaic className="max-sm:hidden" />
      <Mosaic
        columns={6}
        rows={13}
        fit="slice"
        fade={false}
        className="sm:hidden [&_g]:fill-ink/[0.05]"
      />

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-start gap-6 text-left sm:items-center sm:gap-6 sm:text-center">
        <div data-hero-badge className="flex items-center gap-3">
          <span className="relative inline-flex items-center gap-2 rounded-4xl bg-surface-alt/90 py-1.5 pr-3.5 pl-1.5 shadow-card sm:gap-2.5 sm:py-2 sm:pr-4 sm:pl-2">
            <span
              className={cn(
                "grid size-5.5 place-items-center rounded-full transition-colors sm:size-6",
                ai ? "bg-brand" : "bg-[#b9bcc3]",
              )}
            >
              <HugeiconsIcon
                icon={SparklesIcon}
                strokeWidth={2.4}
                className="size-3 text-white"
              />
            </span>
            <span
              className={cn(
                "font-medium text-[12.5px] transition-colors sm:text-[13.5px]",
                ai ? "text-ink" : "text-ink/45",
              )}
            >
              AI In Every Report
            </span>
            {/* @info - The strike runs from the icon to the end of the text, so "off" reads as the whole feature being crossed out. */}
            {ai ? null : (
              <span
                aria-hidden="true"
                className="absolute inset-y-1/2 right-3.5 left-2.5 h-[1.5px] -translate-y-1/2 rounded-full bg-ink/55 sm:right-4"
              />
            )}
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={ai}
            aria-label="AI in every report"
            title={ai ? "Turn AI off" : "Turn AI on"}
            onClick={() => setAi((on) => !on)}
            className={cn(
              "relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/50",
              ai ? "bg-brand" : "bg-[#c9ccd3]",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 left-0 size-5 rounded-full bg-white shadow-sm transition-transform",
                ai ? "translate-x-[22px]" : "translate-x-0.5",
              )}
            />
          </button>
        </div>

        <h1 className="font-bold text-[46px] text-ink leading-[1.03] tracking-[-0.035em] sm:text-balance sm:text-[54px] sm:leading-[1.04] lg:text-[72px]">
          <span className="-mb-[0.22em] block overflow-hidden pb-[0.22em]">
            <span data-hero-line className="block">
              Reporting on Your Schedule
            </span>
          </span>
          <span className="-mb-[0.26em] block overflow-hidden pb-[0.26em]">
            <span data-hero-line className="block sm:whitespace-nowrap">
              <InlineMark icon={SparklesIcon} className="max-sm:hidden" />
              Accountability at{" "}
              <span className="relative inline-block">
                Scale
                <KeywordUnderline />
              </span>
              <InlineMark icon={CheckmarkCircle02Icon} />
            </span>
          </span>
        </h1>

        <p
          data-hero-rest
          className="max-w-none text-[18px] text-muted-foreground leading-[1.55] sm:max-w-[520px] sm:text-[16px]"
        >
          One workspace to draft, review, and track every report, on the
          schedule your organization runs.
        </p>

        <div
          data-hero-rest
          className="mt-2 flex w-full flex-col items-stretch gap-2.5 sm:mt-4 sm:w-auto sm:flex-row sm:items-center sm:gap-3"
        >
          <Button
            render={<Link href="/signup" />}
            nativeButton={false}
            className="h-[52px] w-full rounded-4xl bg-brand px-7 font-medium text-[15px] text-white transition-colors hover:bg-brand-hover sm:h-12 sm:w-auto"
          >
            Get started
          </Button>
          <Button
            render={<Link href="#how-it-works" />}
            nativeButton={false}
            variant="outline"
            className="h-[52px] w-full justify-center rounded-4xl border-hairline bg-surface-alt px-7 font-medium text-[15px] text-ink transition-colors hover:bg-surface-muted sm:h-12 sm:w-auto"
          >
            See how it works
          </Button>
        </div>
      </div>
    </section>
  );
}
