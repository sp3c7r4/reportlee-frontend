"use client";

import {
  ArrowRight01Icon,
  Delete02Icon,
  Message01Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { DataPage } from "@/components/dashboard/page-wrappers";
import { useShell } from "@/components/dashboard/shell-context";
import { Button } from "@/components/ui/button";
import {
  askStream,
  assistant,
  assistantFailure,
  assistantGate,
} from "@/lib/assistant";
import {
  age,
  type Chat,
  type ChatTurn,
  chatTitle,
  greeting,
  loadChats,
  saveChats,
  topicsFor,
} from "@/lib/assistant-chats";
import { reportsApi } from "@/lib/reports";
import { browserStorage } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import {
  AssistantLogo,
  Composer,
  FOCUS,
  INK_ON_EMBER,
  type Mode,
  type SECTIONS,
} from "./assistant-parts";

/**
 * The Assistant is a conversation. A question is answered from the caller's own Reports and the
 * review rows their role already allows, by a model that runs on the server. The answer streams in.
 * Chats are kept in this browser only, per person.
 */

let seq = 0;
const newId = () => `${Date.now()}-${++seq}`;

export function AssistantScreen() {
  const { membership, workspace, user } = useShell();
  const owner = membership.id;
  const [chats, setChats] = useState<Chat[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("ask");
  const [section, setSection] =
    useState<(typeof SECTIONS)[number]["id"]>("accomplishments");
  const [working, setWorking] = useState(false);
  const [periodId, setPeriodId] = useState<string | null>(null);
  const [topicName, setTopicName] = useState("My reports");
  /* @info - Set after mount: the server and the browser can sit in different hours. */
  const [hello, setHello] = useState("Hello. What can I help with?");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);

  const gate = useMemo(
    () =>
      assistantGate({ plan: workspace.plan, aiEnabled: workspace.aiFeatures }),
    [workspace.plan, workspace.aiFeatures],
  );
  const topics = topicsFor(membership.role);
  const topic = topics.find((t) => t.name === topicName) ?? topics[0];
  const active = chats.find((c) => c.id === activeId);

  useEffect(() => {
    setHello(greeting(user.name.split(" ")[0] ?? null, new Date()));
  }, [user.name]);

  useEffect(() => {
    setChats(loadChats(browserStorage(), owner));
    setLoaded(true);
  }, [owner]);

  useEffect(() => {
    if (loaded) saveChats(browserStorage(), owner, chats);
  }, [chats, loaded, owner]);

  useEffect(() => {
    void reportsApi.currentPeriod(workspace.id).then((open) => {
      if (open.ok) setPeriodId(open.data.id);
    });
  }, [workspace.id]);

  useEffect(() => {
    if (stickRef.current)
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  });

  const patchTurns = (chatId: string, fn: (turns: ChatTurn[]) => ChatTurn[]) =>
    setChats((all) =>
      all.map((c) =>
        c.id === chatId
          ? { ...c, updatedAt: Date.now(), turns: fn(c.turns) }
          : c,
      ),
    );

  const send = async (text: string, retry = false) => {
    const trimmed = text.trim();
    if (trimmed === "" || working || !gate.allowed) return;
    const drafting = mode === "draft";
    const id = newId();
    const chatId = activeId ?? id;
    const youId = `${id}-you`;
    const aiId = `${id}-ai`;
    setInput("");
    setWorking(true);
    stickRef.current = true;
    const youTurn: ChatTurn = { id: youId, role: "you", text: trimmed };
    const aiTurn: ChatTurn = { id: aiId, role: "assistant", text: "" };
    if (!activeId) {
      setChats((all) => [
        {
          id: chatId,
          title: chatTitle(trimmed),
          updatedAt: Date.now(),
          turns: [youTurn, aiTurn],
        },
        ...all,
      ]);
      setActiveId(chatId);
    } else if (retry) {
      patchTurns(chatId, (t) => [...t.slice(0, -1), aiTurn]);
    } else {
      patchTurns(chatId, (t) => [...t, youTurn, aiTurn]);
    }

    const controller = new AbortController();
    abortRef.current = controller;
    let failure: string | null = null;
    if (drafting) {
      if (!periodId) {
        failure = "There is no open period to draft for yet.";
      } else {
        const r = await assistant.draft({
          workspaceId: workspace.id,
          periodId,
          section,
          notes: trimmed,
        });
        if (r.ok)
          patchTurns(chatId, (t) =>
            t.map((x) => (x.id === aiId ? { ...x, text: r.data.text } : x)),
          );
        else failure = assistantFailure(r);
      }
    } else {
      const r = await askStream({
        workspaceId: workspace.id,
        question: trimmed,
        periodId: periodId ?? undefined,
        signal: controller.signal,
        onChunk: (chunk) =>
          patchTurns(chatId, (t) =>
            t.map((x) => (x.id === aiId ? { ...x, text: x.text + chunk } : x)),
          ),
      });
      if (!r.ok && !controller.signal.aborted) failure = r.message;
    }
    abortRef.current = null;
    setWorking(false);
    patchTurns(chatId, (t) =>
      t.map((x) => {
        if (x.id !== aiId) return x;
        if (failure) return { ...x, failed: true, text: failure };
        if (x.text.trim() === "")
          return controller.signal.aborted
            ? { ...x, text: "Stopped." }
            : {
                ...x,
                failed: true,
                text: "The Assistant returned nothing. Try again.",
              };
        return x;
      }),
    );
  };

  const goHome = () => {
    abortRef.current?.abort();
    setActiveId(null);
    setInput("");
    inputRef.current?.focus();
  };

  const composer = (
    <Composer
      inputRef={inputRef}
      value={input}
      onChange={setInput}
      onSend={() => void send(input)}
      onStop={() => abortRef.current?.abort()}
      working={working}
      disabled={!gate.allowed}
      placeholder={
        mode === "draft"
          ? "Paste your rough notes and I will write the section"
          : "Ask about your reports, or the work waiting on you"
      }
      mode={active ? undefined : mode}
      onModeChange={setMode}
      section={section}
      onSectionChange={setSection}
    />
  );

  if (!active) {
    return (
      <DataPage>
        <div className="mx-auto w-full max-w-2xl">
          <header className="flex flex-col items-center pt-2 pb-2 text-center">
            <AssistantLogo size={60} />
            <h1 className="mt-3 font-bold text-4xl tracking-tight text-ink">
              Assistant
            </h1>
            <p className="mt-1 max-w-md text-balance text-[13.5px] text-ink/60">
              {gate.allowed ? hello : gate.reason}
            </p>
          </header>

          <div className="mt-6">{composer}</div>

          <section className="mt-5" aria-label="Questions you can ask">
            {mode === "ask" && topics.length > 1 && (
              <div className="mb-3 flex gap-1.5 overflow-x-auto [scrollbar-width:none] sm:justify-center">
                {topics.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    aria-pressed={topic?.name === t.name}
                    onClick={() => setTopicName(t.name)}
                    className={cn(
                      FOCUS,
                      "h-11 shrink-0 rounded-md px-3 font-medium text-[13px] transition-colors focus-visible:ring-inset sm:h-8",
                      topic?.name === t.name
                        ? "bg-ink text-surface"
                        : "bg-surface-muted text-ink/60 hover:text-ink",
                    )}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            )}
            {mode === "ask" && topic && (
              <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {topic.cards.map((card) => (
                  <li key={card.ask}>
                    <button
                      type="button"
                      disabled={!gate.allowed}
                      onClick={() => void send(card.ask)}
                      className={cn(
                        FOCUS,
                        "flex h-full w-full flex-col items-start rounded-xl bg-surface-muted p-3 text-left transition-colors hover:bg-surface-muted/70 disabled:opacity-50",
                      )}
                    >
                      <span className="font-semibold text-[14px] text-ink">
                        {card.title}
                      </span>
                      <span className="mt-0.5 text-[12px] text-ink/60 leading-snug">
                        {card.hint}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {chats.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-2.5 font-semibold text-[13px] text-ink">
                Recent chats
              </h2>
              <ul className="space-y-2">
                {chats.slice(0, 6).map((chat) => (
                  <li
                    key={chat.id}
                    className="flex items-center gap-1 rounded-xl bg-surface-muted pr-1 transition-colors hover:bg-brand-soft"
                  >
                    <button
                      type="button"
                      onClick={() => setActiveId(chat.id)}
                      className={cn(
                        FOCUS,
                        "flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-3 text-left text-[14px] focus-visible:ring-inset",
                      )}
                    >
                      <HugeiconsIcon
                        icon={Message01Icon}
                        size={17}
                        className="shrink-0"
                      />
                      <span className="min-w-0 flex-1 truncate font-medium text-ink">
                        {chat.title}
                      </span>
                      <span className="shrink-0 text-[12px] text-ink/50 tabular-nums">
                        {age(chat.updatedAt, Date.now())}
                      </span>
                    </button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Delete chat: ${chat.title}`}
                      className="size-11 rounded-md text-ink/50 sm:size-8"
                      onClick={() =>
                        setChats((all) => all.filter((c) => c.id !== chat.id))
                      }
                    >
                      <HugeiconsIcon icon={Delete02Icon} size={16} />
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <p className="mt-6 text-center text-[12px] text-ink/45">
            The Assistant is AI and can be wrong. Read it before you act on it.
          </p>
        </div>
      </DataPage>
    );
  }

  const last = active.turns.at(-1);
  return (
    <DataPage className="flex h-[calc(100dvh-5.5rem)] flex-col py-3">
      <header className="mx-auto flex w-full max-w-2xl items-center gap-3 pb-2">
        <h1 className="min-w-0 flex-1 truncate font-semibold text-[14px] text-ink">
          {active.title}
        </h1>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1.5 rounded-md bg-surface-muted"
          onClick={goHome}
        >
          <HugeiconsIcon icon={PencilEdit02Icon} size={15} />
          New chat
        </Button>
      </header>

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          stickRef.current =
            el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <ul className="mx-auto flex w-full max-w-2xl list-none flex-col gap-5 p-0 py-4">
          {active.turns.map((turn, i) =>
            turn.role === "you" ? (
              <li key={turn.id} className="flex justify-end">
                <p
                  className={cn(
                    "max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-[#ff9a6e] px-4 py-2.5 font-medium text-[15px]",
                    INK_ON_EMBER,
                  )}
                >
                  {turn.text}
                </p>
              </li>
            ) : (
              <li key={turn.id} className="flex gap-2.5">
                <AssistantLogo size={28} />
                <div
                  className={cn(
                    "min-w-0 max-w-[90%] rounded-2xl rounded-tl-sm bg-surface-muted px-4 py-3 text-[14.5px] text-ink leading-[1.65]",
                    turn.failed &&
                      "bg-red-50 text-red-800 dark:bg-red-500/15 dark:text-red-200",
                  )}
                >
                  {turn.text === "" && working && turn === last ? (
                    <output className="inline-flex gap-1" aria-live="polite">
                      <span className="sr-only">Writing an answer</span>
                      <span className="size-1.5 animate-bounce rounded-full bg-ink/30" />
                      <span className="size-1.5 animate-bounce rounded-full bg-ink/30 [animation-delay:120ms]" />
                      <span className="size-1.5 animate-bounce rounded-full bg-ink/30 [animation-delay:240ms]" />
                    </output>
                  ) : (
                    <p className="whitespace-pre-line break-words">
                      {turn.text}
                    </p>
                  )}
                  {turn.failed && turn === last && !working && (
                    <button
                      type="button"
                      className="mt-2 font-medium text-[13px] underline"
                      onClick={() => {
                        const asked = active.turns[i - 1];
                        if (asked?.role === "you") void send(asked.text, true);
                      }}
                    >
                      Try again
                    </button>
                  )}
                </div>
              </li>
            ),
          )}
          {last?.role === "assistant" &&
            !working &&
            !last.failed &&
            last.text && (
              <li>
                <button
                  type="button"
                  onClick={goHome}
                  className={cn(
                    FOCUS,
                    "group flex items-center gap-3 rounded-xl bg-surface-muted px-3.5 py-3 text-left font-medium text-[14px] text-ink transition-colors hover:bg-surface-muted/70",
                  )}
                >
                  Ask something else
                  <HugeiconsIcon
                    icon={ArrowRight01Icon}
                    size={16}
                    className="shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5"
                  />
                </button>
              </li>
            )}
        </ul>
      </div>

      <div className="mx-auto w-full max-w-2xl pt-3 pb-2">
        {composer}
        <p className="mt-1.5 text-center text-[12px] text-ink/45">
          The Assistant can be wrong. Read it before you act on it.
        </p>
      </div>
    </DataPage>
  );
}
