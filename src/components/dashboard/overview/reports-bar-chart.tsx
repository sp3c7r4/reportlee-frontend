"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { CycleBar } from "./overview-data";

/**
 * Reports submitted per cycle, with a y axis of gridlines and an x axis of dates.
 *
 * Drawn as SVG at the container's real width (measured, not scaled), so the axis text
 * never stretches. Bars are wide with small gaps and rounded tops; the open cycle is a
 * lighter solid blue (not transparency, so gridlines never show through it) and is the
 * only bar with its value printed. Hovering a bar shows its exact value.
 */

const HEIGHT = 262;
const PAD = { left: 34, right: 8, top: 14, bottom: 26 };

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.floor(entry.contentRect.width)),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A round axis maximum: the expected count, or the next multiple of 4 above the data. */
function axisMax(bars: CycleBar[], expected?: number) {
  const top = Math.max(1, ...bars.map((b) => b.value));
  if (expected && expected >= top) return expected;
  return Math.ceil(top / 4) * 4;
}

export function ReportsBarChart({
  bars,
  expected,
  unit = "reports",
}: {
  bars: CycleBar[];
  expected?: number;
  unit?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const max = axisMax(bars, expected);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const plotW = Math.max(0, width - PAD.left - PAD.right);
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const y = (v: number) => PAD.top + plotH * (1 - v / max);
  const slot = bars.length ? plotW / bars.length : 0;
  const barW = slot * 0.74;
  const r = Math.min(7, barW / 2);

  return (
    <div ref={ref} className="relative w-full">
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`Reports submitted, last ${bars.length}`}
          className="block"
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={y(t)}
                y2={y(t)}
                className="stroke-[#e7e9ee] dark:stroke-[#33353b]"
                strokeWidth={1}
              />
              <text
                x={PAD.left - 10}
                y={y(t) + 4}
                textAnchor="end"
                className="fill-[#6f7177] text-[11px] dark:fill-[#8f9198]"
              >
                {t}
              </text>
            </g>
          ))}

          {bars.map((bar, i) => {
            const cx = PAD.left + slot * (i + 0.5);
            const x = cx - barW / 2;
            const top = y(bar.value);
            const base = y(0);
            const h = base - top;
            const rr = Math.min(r, h);
            const d =
              h <= 0
                ? ""
                : `M${x},${base} V${top + rr} Q${x},${top} ${x + rr},${top} H${x + barW - rr} Q${x + barW},${top} ${x + barW},${top + rr} V${base} Z`;
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions: hover only reveals a value already in the aria-label
              <g
                key={bar.label}
                onMouseEnter={() => setHover(i)}
                onMouseLeave={() => setHover(null)}
              >
                {/* A hit area taller than the bar, so short bars are easy to hover. */}
                <rect
                  x={cx - slot / 2}
                  y={PAD.top}
                  width={slot}
                  height={plotH}
                  fill="transparent"
                />
                {d && (
                  <path
                    d={d}
                    className={cn(
                      bar.open
                        ? "fill-[#a6c9f2] dark:fill-[#24496f]"
                        : "fill-[#257de0] dark:fill-[#338ced]",
                      hover !== null && hover !== i && "opacity-60",
                      "transition-opacity",
                    )}
                  >
                    <title>
                      {`${bar.label}: ${bar.value}${expected ? ` of ${expected}` : ""} ${unit}${bar.open ? " (still open)" : ""}`}
                    </title>
                  </path>
                )}
                <text
                  x={cx}
                  y={HEIGHT - 6}
                  textAnchor="middle"
                  className={cn(
                    "text-[11px]",
                    bar.open
                      ? "fill-[#111114] dark:fill-white"
                      : "fill-[#6f7177] dark:fill-[#8f9198]",
                  )}
                >
                  {bar.label}
                </text>
                {bar.open && h > 0 && (
                  <text
                    x={cx}
                    y={top - 8}
                    textAnchor="middle"
                    className="fill-[#111114] text-[12px] dark:fill-white"
                  >
                    {bar.value}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      )}

      {hover !== null && width > 0 && bars[hover] && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-[#111114] px-2.5 py-1.5 text-[12px] text-white dark:bg-white dark:text-[#111114]"
          style={{
            left: PAD.left + slot * (hover + 0.5),
            top: y(bars[hover].value) - 10,
          }}
        >
          {bars[hover].label} · {bars[hover].value}
          {expected ? ` of ${expected}` : ""}
        </div>
      )}

      <div className="mt-3 flex gap-[18px] pl-[34px] text-[#5b5d63] text-[12px] dark:text-[#a6a8ae]">
        <span className="flex items-center gap-[7px]">
          <span className="size-2.5 rounded-[3px] bg-[#257de0] dark:bg-[#338ced]" />
          Submitted
        </span>
        <span className="flex items-center gap-[7px]">
          <span className="size-2.5 rounded-[3px] bg-[#a6c9f2] dark:bg-[#24496f]" />
          Still open
        </span>
      </div>
    </div>
  );
}
