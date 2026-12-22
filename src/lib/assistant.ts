import type { RosterMember } from "../data/members";
import type { Report, ReportingPeriod } from "../data/reports";
import type { Plan } from "../data/viewer";
import { type AnalyticsViewer, analyticsFor } from "./analytics.ts";
import { aiSwitch } from "./settings.ts";

/**
 * The Assistant, simulated: it answers only from the analytics module, so a figure here
 * and a figure on the Analytics screen are the same figure. A draft is never read, and a
 * question outside the reporting world is declined rather than invented.
 *
 * Keys, prompts and guardrails belong in the backend; nothing here calls a provider.
 */

export type AssistantState = { allowed: boolean; reason: string | null };

export function assistantGate(input: {
  plan: Plan;
  aiEnabled: boolean;
}): AssistantState {
  return aiSwitch(input);
}

export const SUGGESTIONS = [
  "How is our on-time rate?",
  "Who has not submitted?",
  "How long do decisions take?",
  "Which KPIs are being filled in?",
];

export type Answer = {
  text: string;
  /** Sources are structured, so the screen renders them as filters, not ids. */
  sources: string;
};

export function answerFor(input: {
  viewer: AnalyticsViewer;
  reports: Report[];
  roster: RosterMember[];
  period: ReportingPeriod;
  question: string;
}): Answer {
  const view = analyticsFor({
    viewer: input.viewer,
    // A draft is not readable by the Assistant, so it is dropped before anything counts.
    reports: input.reports.filter(
      (report) => report.submissionStatus !== "draft",
    ),
    roster: input.roster,
    period: input.period,
  });

  const checked = `Checked ${view.coverage.submitted} Reports across the Workspace for ${input.period.label}.`;
  const question = input.question.toLowerCase();
  const owner = input.viewer.role === "staff" ? "your" : "the";

  const draftAsked = /draft/.test(question);

  if (draftAsked) {
    return {
      text: `Drafts are not readable here, so I cannot answer from one. ${checked}`,
      sources: input.period.label,
    };
  }

  if (/on.?time|submitted|submission/.test(question)) {
    const card = view.cards.find((row) => row.key === "onTime");
    return {
      text: `For ${owner} on-time rate this period: ${card?.value}. ${card?.detail}. ${checked}`,
      sources: input.period.label,
    };
  }

  if (/late|missing|not submitted|has not/.test(question)) {
    const late = view.cards.find((row) => row.key === "late");
    const missing = view.cards.find((row) => row.key === "missing");
    const names = view.groups.map(
      (group) => `${group.state}: ${group.people.join(", ")}`,
    );
    return {
      text: `${late?.value} late and ${missing?.value} missing of ${view.coverage.expected} expected. ${names.join("; ")}. ${checked}`,
      sources: input.period.label,
    };
  }

  if (/decision|approve|approval|reject/.test(question)) {
    const card = view.cards.find((row) => row.key === "decision");
    return {
      text: `The average time to a decision is ${card?.value}, measured from submission to the first decision. ${checked}`,
      sources: input.period.label,
    };
  }

  if (/kpi|figure|metric/.test(question)) {
    const rows = view.kpis
      .map((kpi) => `${kpi.name}: ${kpi.included} of ${kpi.total} Reports`)
      .join("; ");
    return {
      text:
        rows === ""
          ? `No KPI figures this period. ${checked}`
          : `${rows}. ${checked}`,
      sources: input.period.label,
    };
  }

  return {
    text: `I can only answer questions about Reports in this Workspace: on-time, late, missing, decisions and KPI coverage. ${checked}`,
    sources: input.period.label,
  };
}

/* ---------------------------------------------------------------------------------
 * The live calls. The rules above (`assistantGate`, `answerFor`) stay until every caller
 * reads the server; a screen that keeps them would be answering from samples.
 * -------------------------------------------------------------------------------*/

import { type ApiResult, api } from "./api.ts";
import { browserStorage, readTokens } from "./tokens.ts";

export type AssistantSection = "accomplishments" | "challenges" | "plans";

export type ServerAnswer = {
  text: string;
  model: string;
  sources: string[];
};

export type DraftRequest = {
  workspaceId: string;
  periodId: string;
  section: AssistantSection;
  notes: string;
  tone?: "plain" | "formal";
};

export type AskRequest = {
  workspaceId: string;
  question: string;
  periodId?: string;
};

export const createAssistant = (client: typeof api) => ({
  /** `POST /assistant/draft`: help writing one section, from the caller's own notes. */
  draft: (body: DraftRequest) =>
    client.post<ServerAnswer>("/assistant/draft", body),

  /** `POST /assistant/ask`: a question answered from the caller's own submitted Reports. */
  ask: (body: AskRequest) => client.post<ServerAnswer>("/assistant/ask", body),
});

export type AssistantApi = ReturnType<typeof createAssistant>;

export const assistant = createAssistant(api);

/* @info - A refusal is either `{ message }` or a map of field errors such as `{ question: "Ask a question." }`.
 * Reading only `message` made every field error look like a silent failure. */
export function refusalText(error: unknown): string {
  const fallback = "The Assistant did not answer. Try again.";
  if (!error || typeof error !== "object") return fallback;
  const record = error as Record<string, unknown>;
  if (typeof record.message === "string" && record.message)
    return record.message;
  const first = Object.values(record).find(
    (v): v is string => typeof v === "string" && v !== "",
  );
  return first ?? fallback;
}

/**
 * `POST /assistant/chat`, read as it arrives.
 *
 * The answer is a text stream, not JSON, so the person watches the sentence build instead of a
 * spinner. A refusal is still JSON with its status, which is why the first read is inspected
 * rather than assumed.
 */
export async function askStream(input: {
  workspaceId: string;
  question: string;
  periodId?: string;
  onChunk: (text: string) => void;
  signal?: AbortSignal;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  const base =
    process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";
  const token = readTokens(browserStorage())?.accessToken;
  const response = await fetch(`${base}/assistant/chat`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      workspaceId: input.workspaceId,
      question: input.question,
      ...(input.periodId ? { periodId: input.periodId } : {}),
    }),
    signal: input.signal,
  }).catch(() => null);

  if (!response)
    return {
      ok: false,
      message:
        "Could not reach the Assistant. Check your connection and try again.",
    };
  if (!response.ok || response.headers.get("content-type")?.includes("json")) {
    const body = (await response.json().catch(() => null)) as {
      error?: { message?: string } & Record<string, unknown>;
    } | null;
    return { ok: false, message: refusalText(body?.error) };
  }
  if (!response.body)
    return { ok: false, message: "The Assistant did not answer." };

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    input.onChunk(decoder.decode(value, { stream: true }));
  }
  return { ok: true };
}

/** @info - 429 and 503 are states a person reads, not errors to swallow. */
export const assistantFailure = (result: ApiResult<unknown>): string | null =>
  result.ok ? null : result.message;
