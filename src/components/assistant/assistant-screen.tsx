"use client";

import { ArrowUp02Icon, SparklesIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { Button } from "@/components/ui/button";
import { askStream, assistantGate } from "@/lib/assistant";
import { reportsApi } from "@/lib/reports";
import { cn } from "@/lib/utils";

/**
 * The Assistant is a conversation, not a suggestion wall.
 *
 * A question is answered from the caller's own Reports and from the review rows their role
 * already allows, by a model that runs on the server. The answer streams in, so the person
 * watches the sentence arrive instead of a spinner.
 */

type Turn = {
  id: string;
  role: "you" | "assistant";
  text: string;
  /** True while the answer is still arriving. */
  live?: boolean;
  failed?: boolean;
};

const OPENERS = [
  "Who has not submitted this period?",
  "What did I report last week?",
  "Which of my challenges repeat?",
  "Draft my plans for next week",
];

export function AssistantScreen() {
  const { membership, workspace } = useShell();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [periodId, setPeriodId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const gate = useMemo(
    () =>
      assistantGate({
        plan: workspace.plan,
        aiEnabled: workspace.aiFeatures,
      }),
    [workspace.plan, workspace.aiFeatures],
  );

  useEffect(() => {
    void (async () => {
      const open = await reportsApi.currentPeriod(workspace.id);
      if (open.ok) setPeriodId(open.data.id);
    })();
  }, [workspace.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, []);

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (trimmed === "" || asking) return;
    if (!gate.allowed) return;

    const id = `${Date.now()}`;
    setQuestion("");
    setAsking(true);
    setTurns((current) => [
      ...current,
      { id: `${id}-you`, role: "you", text: trimmed },
      { id: `${id}-ai`, role: "assistant", text: "", live: true },
    ]);

    const result = await askStream({
      workspaceId: workspace.id,
      question: trimmed,
      periodId: periodId ?? undefined,
      onChunk: (chunk) =>
        setTurns((current) =>
          current.map((turn) =>
            turn.id === `${id}-ai`
              ? { ...turn, text: turn.text + chunk }
              : turn,
          ),
        ),
    });

    setAsking(false);
    setTurns((current) =>
      current.map((turn) => {
        if (turn.id !== `${id}-ai`) return turn;
        if (result.ok && turn.text.trim() !== "")
          return { ...turn, live: false };
        return {
          ...turn,
          live: false,
          failed: true,
          text: result.ok
            ? "The Assistant returned nothing. Try again."
            : result.message,
        };
      }),
    );
  };

  return (
    <div className="flex min-h-[calc(100dvh-4rem)] w-full flex-col px-4 py-6 sm:px-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 font-bold text-[24px] text-ink tracking-[-0.03em]">
            <HugeiconsIcon icon={SparklesIcon} className="size-5 text-ink/60" />
            Assistant
          </h1>
          <p className="mt-1 text-[13px] text-ink/60">
            Answers from your Reports and the work you may review.
          </p>
        </div>
        {gate.allowed ? null : (
          <p className="max-w-[280px] text-right text-[12px] text-ink/55">
            {gate.reason}
          </p>
        )}
      </header>

      <div className="mt-4 flex w-full max-w-[720px] flex-1 flex-col gap-3">
        {turns.length === 0 ? (
          <div className="rounded-xl border border-hairline border-dashed px-4 py-8 text-center">
            <p className="text-[13.5px] text-ink/70">
              Ask about what you reported, or about the work waiting on you.
            </p>
            <p className="mt-1 text-[12px] text-ink/45">
              Everything it answers comes from this Workspace and what your role
              may see.
            </p>
          </div>
        ) : null}

        <ul className="flex list-none flex-col gap-3 p-0">
          {turns.map((turn) => (
            <li
              key={turn.id}
              className={cn(
                "max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-[1.65]",
                turn.role === "you"
                  ? "self-end bg-ink text-surface"
                  : "self-start border border-hairline bg-surface",
                turn.failed && "border-destructive/40 text-destructive",
              )}
            >
              {turn.text === "" && turn.live ? (
                <output className="inline-flex gap-1" aria-live="polite">
                  <span className="sr-only">Writing an answer</span>
                  <span className="size-1.5 animate-bounce rounded-full bg-ink/30" />
                  <span className="size-1.5 animate-bounce rounded-full bg-ink/30 [animation-delay:120ms]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-ink/30 [animation-delay:240ms]" />
                </output>
              ) : (
                <p className="whitespace-pre-line">{turn.text}</p>
              )}
            </li>
          ))}
        </ul>

        {turns.length === 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {OPENERS.map((line) => (
              <button
                key={line}
                type="button"
                disabled={!gate.allowed}
                onClick={() => void send(line)}
                className="min-h-9 rounded-full border border-hairline px-3 text-[12px] text-ink/70 hover:bg-surface-muted disabled:opacity-40"
              >
                {line}
              </button>
            ))}
          </div>
        ) : null}

        <div ref={endRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(question);
        }}
        className="sticky bottom-4 mt-4 flex w-full max-w-[720px] items-end gap-2 rounded-2xl border border-hairline bg-surface p-2"
      >
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void send(question);
            }
          }}
          rows={1}
          disabled={!gate.allowed || asking}
          placeholder="Ask about your reports, or the work waiting on you"
          aria-label="Ask the Assistant"
          className="max-h-40 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[13.5px] text-ink outline-none disabled:opacity-50"
        />
        <Button
          type="submit"
          disabled={!gate.allowed || asking || question.trim() === ""}
          aria-label="Send"
          className="size-10 shrink-0 rounded-xl bg-ink text-surface disabled:opacity-40"
        >
          <HugeiconsIcon icon={ArrowUp02Icon} className="size-4" />
        </Button>
      </form>

      <p className="mt-2 text-[11.5px] text-ink/40">
        A drafting aid. Read it before you send it.
      </p>
      <input type="hidden" value={membership.id} readOnly />
    </div>
  );
}
