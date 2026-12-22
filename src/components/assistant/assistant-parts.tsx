"use client";

import {
  ArrowDown01Icon,
  ArrowUp02Icon,
  Message01Icon,
  PencilEdit02Icon,
  StopIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { RefObject } from "react";
import { Monogram } from "@/components/brand/monogram";
import { Button } from "@/components/ui/button";
import type { AssistantSection } from "@/lib/assistant";
import { cn } from "@/lib/utils";

export const FOCUS =
  "outline-none focus-visible:ring-2 focus-visible:ring-ring";

/* @info - The frame and the mode tabs share one ember texture, each shifted by its own position so the
   grain runs through the joint without a seam. The image is the honey texture of the sister product,
   recoloured to Reportlee's orange (#ff6b2c). */
const TAB_LEFT = 24;
const TAB_WIDTH = 104;
const TAB_GAP = 4;
const TAB_HEIGHT = 36;
const ember = (x: number, y: number) => ({
  backgroundColor: "#ff6b2c",
  backgroundImage: "url(/images/assistant/ember-grunge.webp)",
  backgroundSize: "720px 240px",
  backgroundPosition: `${-x}px ${-y}px`,
});

export const INK_ON_EMBER = "text-[#2a1208]";

export function AssistantLogo({ size }: { size: number }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <Monogram className="size-full" />
    </span>
  );
}

export type Mode = "ask" | "draft";
const MODES = [
  { mode: "ask", label: "Ask", icon: Message01Icon },
  { mode: "draft", label: "Draft", icon: PencilEdit02Icon },
] as const;

export const SECTIONS: { id: AssistantSection; label: string }[] = [
  { id: "accomplishments", label: "Accomplishments" },
  { id: "challenges", label: "Challenges" },
  { id: "plans", label: "Next week" },
];

export function Composer({
  inputRef,
  value,
  onChange,
  onSend,
  onStop,
  working,
  disabled,
  placeholder,
  mode,
  onModeChange,
  section,
  onSectionChange,
}: {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  working: boolean;
  disabled: boolean;
  placeholder: string;
  /** Left out inside a chat, where the tabs are not shown. */
  mode?: Mode;
  onModeChange?: (mode: Mode) => void;
  section: AssistantSection;
  onSectionChange: (section: AssistantSection) => void;
}) {
  const drafting = mode === "draft";
  const form = (
    <form
      /* @info - No focus ring: the ember frame is the border, and an inner ring drew a second edge. */
      className="rounded-[13px] bg-surface"
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
    >
      <textarea
        ref={inputRef}
        value={value}
        rows={mode ? 3 : 2}
        maxLength={drafting ? 2000 : 500}
        disabled={disabled}
        aria-label={drafting ? "Notes to draft from" : "Ask the Assistant"}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            onSend();
          }
        }}
        /* text-base on a phone: a smaller size makes iOS zoom the page when the box is focused. */
        className="field-sizing-content block max-h-40 w-full resize-none bg-transparent px-3.5 pt-3 pb-1 text-base text-ink caret-brand outline-none placeholder:text-ink/45 disabled:opacity-50 sm:text-[15px]"
      />
      <div className="flex items-center justify-between gap-3 p-2">
        <div className="relative min-w-0 max-w-[75%]">
          {drafting ? (
            <>
              <select
                aria-label="Which section should the Assistant draft?"
                value={section}
                onChange={(e) =>
                  onSectionChange(e.target.value as AssistantSection)
                }
                className={cn(
                  FOCUS,
                  "field-sizing-content h-11 max-w-full appearance-none truncate rounded-lg bg-transparent pr-8 pl-2 font-medium text-[13px] text-ink/60 hover:bg-surface-muted hover:text-ink sm:h-9",
                )}
              >
                {SECTIONS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <HugeiconsIcon
                icon={ArrowDown01Icon}
                size={15}
                className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink/50"
              />
            </>
          ) : (
            <span className="block truncate pl-2 text-[12px] text-ink/45">
              Answers use your Workspace only
            </span>
          )}
        </div>
        {working ? (
          <Button
            type="button"
            size="icon"
            aria-label="Stop answering"
            onClick={onStop}
            className="size-11 rounded-md bg-ink text-surface hover:bg-ink/85 sm:size-10"
          >
            <HugeiconsIcon icon={StopIcon} size={17} />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            aria-label="Send"
            disabled={disabled || !value.trim()}
            className={cn(
              "size-11 rounded-md bg-brand hover:bg-brand-hover disabled:bg-surface-muted disabled:text-ink/40 disabled:opacity-100 sm:size-10",
              INK_ON_EMBER,
            )}
          >
            <HugeiconsIcon icon={ArrowUp02Icon} size={18} />
          </Button>
        )}
      </div>
    </form>
  );

  return (
    <div>
      {mode && (
        // biome-ignore lint/a11y/useSemanticElements: a pair of toggle buttons
        <div
          className="flex"
          style={{ marginLeft: TAB_LEFT, gap: TAB_GAP }}
          role="group"
          aria-label="What should the Assistant do?"
        >
          {MODES.map((item, i) => (
            <button
              key={item.mode}
              type="button"
              aria-pressed={mode === item.mode}
              onClick={() => onModeChange?.(item.mode)}
              className={cn(
                FOCUS,
                "flex items-center justify-center gap-1.5 rounded-t-xl font-semibold text-[13px] focus-visible:ring-inset",
                mode === item.mode
                  ? INK_ON_EMBER
                  : "bg-surface-muted text-ink/60 hover:text-ink",
              )}
              style={{
                width: TAB_WIDTH,
                height: TAB_HEIGHT,
                ...(mode === item.mode
                  ? ember(TAB_LEFT + i * (TAB_WIDTH + TAB_GAP), 0)
                  : null),
              }}
            >
              <HugeiconsIcon icon={item.icon} size={16} />
              {item.label}
            </button>
          ))}
        </div>
      )}
      <div className="rounded-[19px] p-1.5" style={ember(0, TAB_HEIGHT)}>
        {form}
      </div>
    </div>
  );
}
