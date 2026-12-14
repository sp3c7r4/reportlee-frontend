import type { Report, ReportDraft, ReportingPeriod } from "../data/reports.ts";
import { api, type ApiResult as CallResult } from "./api.ts";
import { auditSummary, recordAudit } from "./audit.ts";

/**
 * Draft storage and the report calls.
 *
 * The calls below are the documented contract: `GET /api/v1/reporting-periods/current`,
 * `GET /api/v1/reports/draft`, `PATCH /api/v1/reports/draft`,
 * `POST /api/v1/reports/:id/submit`. Nothing answers them yet, so a `simulate*`
 * function does, the same way `src/lib/auth.ts` answers auth. Wiring the backend is
 * the flag plus these paths, not a rewrite.
 *
 * `Storage` is injected so the failure path (quota, private mode, a broken browser)
 * is testable without one.
 */

export const DRAFT_PREFIX = "reportlee.report.draft";

export type StorageLike = Pick<
  Storage,
  "getItem" | "setItem" | "removeItem" | "key" | "length"
>;

export type WriteResult = { ok: true } | { ok: false; message: string };

export const EDIT_PREFIX = "reportlee.report.edit";
export const HANDOFF_PREFIX = "reportlee.report.handoff";
export const HIDDEN_PREFIX = "reportlee.report.hidden";
export const SAVED_PREFIX = "reportlee.report.saved";

export function draftKey(membershipId: string, periodId: string): string {
  return `${DRAFT_PREFIX}.${membershipId}.${periodId}`;
}

/** The private edit copy: autosave goes here, and the live Report is untouched. */
export function editCopyKey(membershipId: string, reportId: string): string {
  return `${EDIT_PREFIX}.${membershipId}.${reportId}`;
}

function handoffKey(membershipId: string): string {
  return `${HANDOFF_PREFIX}.${membershipId}`;
}

function hiddenKey(membershipId: string): string {
  return `${HIDDEN_PREFIX}.${membershipId}`;
}

/** One shot: written by the Report page, consumed by the form, then gone. */
export function putHandoff(
  storage: StorageLike,
  membershipId: string,
  reportId: string,
): void {
  try {
    storage.setItem(handoffKey(membershipId), reportId);
  } catch {
    /* @info - A handoff that cannot be stored simply opens the plain form. */
  }
}

export function takeHandoff(
  storage: StorageLike,
  membershipId: string,
): string | null {
  try {
    const key = handoffKey(membershipId);
    const value = storage.getItem(key);
    if (!value) return null;
    storage.removeItem(key);
    return value;
  } catch {
    return null;
  }
}

/** A deleted Report stays hidden on this device: the server owns the real delete. */
export function hideReport(
  storage: StorageLike,
  membershipId: string,
  reportId: string,
): void {
  const ids = hiddenReportIds(storage, membershipId);
  if (ids.includes(reportId)) return;
  try {
    storage.setItem(
      hiddenKey(membershipId),
      JSON.stringify([...ids, reportId]),
    );
  } catch {
    /* @info - Nothing to do: the row comes back on the next load. */
  }
}

export function hiddenReportIds(
  storage: StorageLike,
  membershipId: string,
): string[] {
  try {
    const raw = storage.getItem(hiddenKey(membershipId));
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/** Sign out: everything this Membership left behind, and nothing else. */
export function clearReportStateFor(
  storage: StorageLike,
  membershipId: string,
): void {
  clearDraftsFor(storage, membershipId);
  const prefixes = [
    `${EDIT_PREFIX}.${membershipId}.`,
    `${HANDOFF_PREFIX}.${membershipId}`,
    `${HIDDEN_PREFIX}.${membershipId}`,
    `${SAVED_PREFIX}.${membershipId}`,
    `reportlee.audit.${membershipId}`,
  ];
  const doomed: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key && prefixes.some((prefix) => key.startsWith(prefix)))
      doomed.push(key);
  }
  for (const key of doomed) {
    try {
      storage.removeItem(key);
    } catch {
      /* @info - Unreadable state is state we no longer care about. */
    }
  }
}

export function readDraft(
  storage: StorageLike,
  key: string,
): ReportDraft | null {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as ReportDraft;
  } catch {
    return null;
  }
}

export function writeDraft(
  storage: StorageLike,
  key: string,
  draft: ReportDraft,
): WriteResult {
  try {
    storage.setItem(key, JSON.stringify(draft));
    return { ok: true };
  } catch {
    // A save indicator that lies is worse than none: people close the tab on it.
    return { ok: false, message: "Couldn't save on this device." };
  }
}

/** Sign out: this Membership's drafts go, the theme and anyone else's draft stay. */
export function clearDraftsFor(
  storage: StorageLike,
  membershipId: string,
): void {
  const prefix = `${DRAFT_PREFIX}.${membershipId}.`;
  const doomed: string[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith(prefix)) doomed.push(key);
  }
  for (const key of doomed) {
    try {
      storage.removeItem(key);
    } catch {
      /* @info - Nothing useful to do: the draft was unreadable anyway. */
    }
  }
}

/** @info - Only files that finished uploading (or older metadata-only ones) are saved. */
export function savedAttachments(list: ReportDraft["attachments"]) {
  return list
    .filter((file) => file.progress === undefined && !file.error)
    .map(({ name, size, type, key }) => ({
      name,
      size,
      type,
      uploaded: Boolean(key),
      ...(key ? { key } : {}),
    }));
}

export function draftBody(draft: ReportDraft) {
  // No authorMembershipId: the server takes the Membership from the token.
  return {
    periodId: draft.periodId,
    accomplishments: draft.accomplishments,
    challenges: draft.challenges,
    plans: draft.plans,
    kpis: draft.kpis,
    attachments: savedAttachments(draft.attachments),
    taggedMembershipIds: draft.taggedMembershipIds,
    location: draft.location,
  };
}

/**
 * One shot: set on a successful submit, read once by the confirmation on /dashboard
 * and cleared. A stored flag beats a query parameter, which the user ruled out for
 * choosing a state.
 */
export const SUBMITTED_KEY = "reportlee.report.submitted";

export type ApiResult<T> =
  | { success: true; data: T }
  | { success: false; error: { message: string } };

export function readEditCopy(
  storage: StorageLike,
  membershipId: string,
  reportId: string,
): ReportDraft | null {
  return readDraft(storage, editCopyKey(membershipId, reportId));
}

export function writeEditCopy(
  storage: StorageLike,
  membershipId: string,
  reportId: string,
  draft: ReportDraft,
): WriteResult {
  return writeDraft(storage, editCopyKey(membershipId, reportId), draft);
}

export function clearEditCopy(
  storage: StorageLike,
  membershipId: string,
  reportId: string,
): void {
  try {
    storage.removeItem(editCopyKey(membershipId, reportId));
  } catch {
    /* @info - An unreadable copy is nothing to keep. */
  }
}

/**
 * `GET /api/v1/reports?periodId=&status=` and `GET /api/v1/reports/:id`, simulated over
 * the sample rows. The server decides which rows a person may see; here the rows are
 * already the Membership's own.
 */
/** Edits live on this device until the server owns them. Cleared on sign out. */
export function savedReports(
  storage: StorageLike,
  membershipId: string,
): Record<string, Report> {
  try {
    const raw = storage.getItem(`${SAVED_PREFIX}.${membershipId}`);
    return raw ? (JSON.parse(raw) as Record<string, Report>) : {};
  } catch {
    return {};
  }
}

export async function loadReports(
  storage: StorageLike,
  membershipId: string,
  hidden: string[],
): Promise<ApiResult<Report[]>> {
  const { SAMPLE_REPORTS } = await import("../data/reports.ts");
  const saved = savedReports(storage, membershipId);
  return {
    success: true,
    data: SAMPLE_REPORTS.filter((report) => !hidden.includes(report.id)).map(
      (report) => saved[report.id] ?? report,
    ),
  };
}

export async function loadReport(
  storage: StorageLike,
  membershipId: string,
  id: string,
  hidden: string[],
): Promise<ApiResult<Report>> {
  const { reportById } = await import("../data/reports.ts");
  const report = savedReports(storage, membershipId)[id] ?? reportById(id);
  if (!report || hidden.includes(id)) {
    return {
      success: false,
      error: { message: "That Report could not be found." },
    };
  }
  return { success: true, data: report };
}

/**
 * `PATCH /api/v1/reports/:id`, simulated. Saves an edit, records one revision with the
 * previous content, and adds the Edited event. A closed window is refused here.
 */
export async function saveReport(
  storage: StorageLike,
  membershipId: string,
  report: Report,
  draft: ReportDraft,
  now: string,
): Promise<ApiResult<Report>> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  const lock = report.windowStartedAt
    ? Date.parse(report.windowStartedAt) + report.editWindowMinutes * 60_000
    : null;
  const locked =
    report.reviewStatus === "approved" ||
    (lock !== null &&
      Date.parse(now) > lock &&
      report.reviewStatus !== "rejected");

  if (locked) {
    return {
      success: false,
      error: { message: "This Report is locked: the edit window has closed." },
    };
  }

  const updated: Report = {
    ...report,
    ...draft,
    reviewStatus: "pending",
    revisions: [
      ...report.revisions,
      {
        at: now,
        previous: {
          accomplishments: report.accomplishments,
          challenges: report.challenges,
          plans: report.plans,
          kpis: report.kpis,
          attachments: report.attachments,
          taggedMembershipIds: report.taggedMembershipIds,
          location: report.location,
        },
      },
    ],
    events: [
      ...report.events,
      {
        kind: "edited",
        at: now,
        actorMembershipId: report.authorMembershipId,
      },
    ],
    updatedAt: now,
  };

  try {
    storage.setItem(
      `${SAVED_PREFIX}.${membershipId}`,
      JSON.stringify({
        ...savedReports(storage, membershipId),
        [report.id]: updated,
      }),
    );
  } catch {
    return {
      success: false,
      error: { message: "That could not be saved on this device." },
    };
  }

  recordAudit(storage, membershipId, {
    at: now,
    actorMembershipId: report.authorMembershipId,
    action: "edited",
    target: report.id,
    summary: auditSummary("edited", "", `Revision ${updated.revisions.length}`),
  });

  return { success: true, data: updated };
}

/* ---------------------------------------------------------------------------------
 * The API calls. The storage helpers above keep a device-local copy; these are what the
 * server is asked, and the server decides what a person may see.
 * -------------------------------------------------------------------------------*/

/** The fields a draft carries apart from its ids and its clocks. */
export type DraftContent = {
  accomplishments: string;
  challenges: string;
  plans: string;
  kpis: ReportDraft["kpis"];
  attachments: ReportDraft["attachments"];
  taggedMembershipIds: string[];
  location: ReportDraft["location"];
};

/** What the review list draws: who wrote it, where, and what state it is in. */
export type ReviewReportDto = {
  id: string;
  authorMembershipId: string;
  authorName: string;
  space: string | null;
  spaceId: string | null;
  periodId: string;
  periodLabel: string;
  submissionStatus: ReportDraft["submissionStatus"];
  reviewStatus: ReportDraft["reviewStatus"];
  submittedAt: string;
};

export type ReportListOptions = {
  periodId?: string;
  /** `draft` asks for the caller's drafts instead of their reports. */
  status?: "draft";
  limit?: number;
  offset?: number;
};

const params = (values: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) search.set(key, String(value));
  }
  const text = search.toString();
  return text === "" ? "" : `?${text}`;
};

/* @info - A list the API answers with null is an empty list, never "still loading". */
const asRows = <T>(result: CallResult<T[] | null>): CallResult<T[]> =>
  result.ok
    ? { ok: true, data: result.data ?? [] }
    : { ok: false, message: result.message };

export const createReports = (client: typeof api) => {
  const saveDraft = (periodId: string, content: DraftContent) =>
    client.patch<ReportDraft>("/reports/draft", { periodId, ...content });
  const submit = (reportId: string) =>
    client.post<Report>(`/reports/${reportId}/submit`, {});

  return {
    /** `GET /reporting-periods/current?workspaceId=`. The server owns the calendar. */
    currentPeriod: (workspaceId: string) =>
      client.get<ReportingPeriod>(
        `/reporting-periods/current${params({ workspaceId })}`,
      ),

    /** `GET /reports/draft?periodId=`: the caller's open draft, if one is being written. */
    draft: (periodId: string) =>
      client.get<ReportDraft | null>(`/reports/draft${params({ periodId })}`),

    saveDraft,

    /** `POST /reports/:id/submit`. The id is the draft's, not the period's. */
    submit,

    /**
     * @info - Save, then submit the id the server answered with. A failed save stops here, so
     * nothing is submitted that the server did not store.
     */
    send: async (
      periodId: string,
      content: DraftContent,
    ): Promise<CallResult<Report>> => {
      const saved = await saveDraft(periodId, content);
      if (!saved.ok) return saved;
      return submit(saved.data.id);
    },

    /** The caller's own reports. Never anyone else's: the server scopes this by token. */
    myReports: async (
      workspaceId: string,
      options: ReportListOptions = {},
    ): Promise<CallResult<Report[]>> =>
      asRows(
        await client.get<Report[] | null>(
          `/reports${params({ workspaceId, ...options })}`,
        ),
      ),

    /** `POST /reports/attachments/presign`: a signed PUT link for one file. */
    presignAttachment: (file: { name: string; size: number; type: string }) =>
      client.post<{ uploadUrl: string; key: string }>(
        "/reports/attachments/presign",
        {
          filename: file.name,
          contentType: file.type || "application/octet-stream",
          size: file.size,
        },
      ),

    /** `GET /reports/:id/attachments/download`: a short-lived link to one file. */
    attachmentUrl: (reportId: string, key: string) =>
      client.get<{ url: string }>(
        `/reports/${reportId}/attachments/download${params({ key })}`,
      ),

    one: (reportId: string) => client.get<Report>(`/reports/${reportId}`),

    /**
     * `POST /reports/:id/review`. The server decides who may and records it once; the comment
     * is the reason, required for a change request.
     */
    review: (
      reportId: string,
      input: { decision: "approved" | "changes_requested"; comment?: string },
    ) => client.post<Report>(`/reports/${reportId}/review`, input),

    /** `GET /workspaces/:wsId/reports`: what the caller may review, scoped by role. */
    reviewList: async (
      workspaceId: string,
      options: ReportListOptions = {},
    ): Promise<CallResult<ReviewReportDto[]>> =>
      asRows(
        await client.get<ReviewReportDto[] | null>(
          `/workspaces/${workspaceId}/reports${params({ ...options })}`,
        ),
      ),
  };
};

export type ReportsApi = ReturnType<typeof createReports>;

export const reportsApi = createReports(api);
