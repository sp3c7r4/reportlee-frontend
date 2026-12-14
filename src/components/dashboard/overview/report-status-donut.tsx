"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { StatusKey, StatusSlice } from "./overview-data";

/**
 * Report status this cycle: a four-colour donut with the submitted count in the middle
 * and a key that writes out every count and percentage.
 *
 * The colours are a fixed categorical order checked for colour-blind separation in
 * both themes. The yellow is the same in light and dark on purpose (it means "not
 * submitted" everywhere in the app). The key carries the numbers, so the chart never
 * relies on colour alone.
 */

const COLOURS: Record<StatusKey, string> = {
  approved: "stroke-[#00b894] dark:stroke-[#00a888]",
  review: "stroke-[#f47230] dark:stroke-[#e76624]",
  sentBack: "stroke-[#257de0] dark:stroke-[#338ced]",
  missing: "stroke-[#f2a600] dark:stroke-[#f2a600]",
};
const SWATCH: Record<StatusKey, string> = {
  approved: "bg-[#00b894] dark:bg-[#00a888]",
  review: "bg-[#f47230] dark:bg-[#e76624]",
  sentBack: "bg-[#257de0] dark:bg-[#338ced]",
  missing: "bg-[#f2a600] dark:bg-[#f2a600]",
};

const SIZE = 168;
const STROKE = 22;
const GAP = 2.5;

export function ReportStatusDonut({
  slices,
  submitted,
  expected,
}: {
  slices: StatusSlice[];
  submitted: number;
  expected: number;
}) {
  const [hover, setHover] = useState<StatusKey | null>(null);
  const total = slices.reduce((sum, s) => sum + s.value, 0) || 1;
  const r = (SIZE - STROKE) / 2;
  const c = 2 * Math.PI * r;
  const pct = (v: number) => Math.round((100 * v) / total);

  let offset = 0;
  const arcs = slices.map((s) => {
    const len = (c * s.value) / total;
    const arc = { ...s, len, offset };
    offset += len;
    return arc;
  });

  return (
    <div>
      <div className="flex justify-center">
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="img"
          aria-label={`Report status: ${slices.map((s) => `${s.label} ${s.value}`).join(", ")}`}
        >
          {arcs.map((a) =>
            a.value > 0 ? (
              // biome-ignore lint/a11y/noStaticElementInteractions: hover only highlights a slice whose value is in the key
              <circle
                key={a.key}
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={r}
                fill="none"
                strokeWidth={hover === a.key ? STROKE + 4 : STROKE}
                strokeDasharray={`${Math.max(0, a.len - GAP)} ${c - a.len + GAP}`}
                strokeDashoffset={-a.offset}
                transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
                className={cn(
                  COLOURS[a.key],
                  "transition-[stroke-width,opacity]",
                  hover && hover !== a.key && "opacity-50",
                )}
                onMouseEnter={() => setHover(a.key)}
                onMouseLeave={() => setHover(null)}
              >
                <title>{`${a.label}: ${a.value} (${pct(a.value)}%)`}</title>
              </circle>
            ) : null,
          )}
          <text
            x={SIZE / 2}
            y={SIZE / 2 + 4}
            textAnchor="middle"
            className="fill-[#111114] text-[26px] tracking-[-0.02em] dark:fill-white"
          >
            {submitted}
            <tspan className="fill-[#6f7177] text-[15px] dark:fill-[#8f9198]">
              {` / ${expected}`}
            </tspan>
          </text>
          <text
            x={SIZE / 2}
            y={SIZE / 2 + 24}
            textAnchor="middle"
            className="fill-[#6f7177] text-[11.5px] dark:fill-[#8f9198]"
          >
            submitted
          </text>
        </svg>
      </div>

      <ul className="mt-3.5">
        {slices.map((s) => (
          <li
            key={s.key}
            onMouseEnter={() => setHover(s.key)}
            onMouseLeave={() => setHover(null)}
            className="flex h-[26px] items-center gap-2.5 text-[13px]"
          >
            <span
              className={cn("size-2.5 shrink-0 rounded-[3px]", SWATCH[s.key])}
            />
            <span className="flex-1 font-light text-[#5b5d63] dark:text-[#a6a8ae]">
              {s.label}
            </span>
            <span>{s.value}</span>
            <span className="w-[34px] text-right text-[#6f7177] dark:text-[#8f9198]">
              {pct(s.value)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
