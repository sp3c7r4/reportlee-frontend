/**
 * The Assistant's recent chats and opening line, as plain functions. Chats live in this browser only
 * (localStorage, per person), never on the server, so a shared computer keeps them apart by key.
 */

export type ChatTurn = {
  id: string;
  role: "you" | "assistant";
  text: string;
  failed?: boolean;
};
export type Chat = {
  id: string;
  title: string;
  updatedAt: number;
  turns: ChatTurn[];
};

const KEY = (owner: string) => `reportlee.assistant.chats.${owner}`;
export const MAX_CHATS = 20;
const MAX_TURNS = 60;

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

/** Never throws: a blocked or full storage just means no history. */
export function loadChats(storage: Storage | null, owner: string): Chat[] {
  try {
    const raw = storage?.getItem(KEY(owner));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (c): c is Chat =>
          !!c &&
          typeof c.id === "string" &&
          typeof c.title === "string" &&
          typeof c.updatedAt === "number" &&
          Array.isArray(c.turns),
      )
      .slice(0, MAX_CHATS);
  } catch {
    return [];
  }
}

export function saveChats(
  storage: Storage | null,
  owner: string,
  chats: Chat[],
) {
  try {
    const trimmed = chats
      .slice(0, MAX_CHATS)
      .map((c) => ({ ...c, turns: c.turns.slice(-MAX_TURNS) }));
    storage?.setItem(KEY(owner), JSON.stringify(trimmed));
  } catch {
    /* @info - History is a convenience; the chat on screen is unaffected. */
  }
}

/** The first question, shortened, is the title. */
export function chatTitle(question: string): string {
  const t = question.trim().replace(/\s+/g, " ");
  return t.length > 48 ? `${t.slice(0, 47)}…` : t || "New chat";
}

export function age(time: number, now: number): string {
  const minutes = Math.floor((now - time) / 60_000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}

const LINES = {
  morning: ["What needs doing first", "Where should we start"],
  afternoon: ["What should we look at", "What can I help with today"],
  evening: ["What should we look at before today ends", "What can I help with"],
  night: [
    "Still working? What can I help with",
    "What do you want to clear up",
  ],
} as const;

function dayPart(hour: number) {
  if (hour >= 5 && hour < 12) return "morning" as const;
  if (hour >= 12 && hour < 17) return "afternoon" as const;
  if (hour >= 17 && hour < 22) return "evening" as const;
  return "night" as const;
}

/** The line changes by the hour, so a reload is not always the same sentence, but it holds still while a tab is open. */
export function greeting(firstName: string | null, now: Date): string {
  const part = dayPart(now.getHours());
  const lines = LINES[part];
  const line = lines[Math.floor(now.getTime() / 3_600_000) % lines.length];
  const hello = part === "night" ? "Hello" : `Good ${part}`;
  const who = firstName?.trim() ? `, ${firstName.trim()}` : "";
  return `${hello}${who}. ${line}?`;
}

export type Card = { title: string; hint: string; ask: string };
export type Topic = { name: string; cards: Card[]; teamOnly?: boolean };

export const TOPICS: Topic[] = [
  {
    name: "My reports",
    cards: [
      {
        title: "Last week",
        hint: "What I reported",
        ask: "What did I report last week?",
      },
      {
        title: "Repeating blockers",
        hint: "Challenges that come back",
        ask: "Which of my challenges repeat?",
      },
      {
        title: "Plan ahead",
        hint: "Draft next week's plans",
        ask: "Draft my plans for next week",
      },
      {
        title: "My KPIs",
        hint: "Figures I have reported",
        ask: "Which KPI figures have I reported this period?",
      },
    ],
  },
  {
    name: "My team",
    teamOnly: true,
    cards: [
      {
        title: "Who is missing",
        hint: "Not submitted yet",
        ask: "Who has not submitted this period?",
      },
      {
        title: "Blockers",
        hint: "What is holding people up",
        ask: "What is blocking my team?",
      },
      {
        title: "Waiting for review",
        hint: "Reports to decide",
        ask: "Which reports are waiting for my review?",
      },
      {
        title: "Late reports",
        hint: "Who was late",
        ask: "Who was late this period?",
      },
    ],
  },
];

export const topicsFor = (role: "admin" | "head" | "staff"): Topic[] =>
  TOPICS.filter((t) => !t.teamOnly || role !== "staff");
