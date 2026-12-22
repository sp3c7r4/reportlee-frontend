"use client";

import {
  Delete02Icon,
  File01Icon,
  Location01Icon,
  Search01Icon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TopBarAction, useShell } from "@/components/dashboard/shell-context";
import { SpacePanel } from "@/components/people/space-screen";
import { Button } from "@/components/ui/button";
import {
  type Attachment,
  COLLEAGUES,
  type Colleague,
  type Report,
  type ReportDraft,
  type ReportingPeriod,
  type ReportLocation,
  SAMPLE_NOW,
  SUBMISSION_WINDOW_MS,
} from "@/data/reports";
import { putWithProgress } from "@/lib/attachment-upload";
import { recordAudit } from "@/lib/audit";
import {
  gate,
  mergeDraft,
  requestSuggestion,
  type Suggestion,
} from "@/lib/drafting";
import { type KpiTemplateRow, members } from "@/lib/members";
import {
  ACCOMPLISHMENTS_MIN,
  ATTACHMENT_MAX_FILES,
  attachmentsRefusal,
  COLLEAGUE_CAP,
  type DraftProblem,
  type FieldId,
  htmlToText,
  type KpiProblem,
  type KpiRowInput,
  normaliseKpiRows,
  removeColleague,
  sectionTone,
  selectColleague,
  submissionStatusFor,
  submitBlockers,
} from "@/lib/report-draft";
import { primaryAction } from "@/lib/report-view";
import {
  clearEditCopy,
  type DraftContent,
  hiddenReportIds,
  putHandoff,
  readEditCopy,
  reportsApi,
  SUBMITTED_KEY,
  savedAttachments,
  saveReport,
  takeHandoff,
  writeEditCopy,
} from "@/lib/reports";
import { cn } from "@/lib/utils";
import { RichTextSection } from "./rich-text-section";

/* @info - The whole form is tidy, not guarded: the server decides who may submit. The
   blocked states below exist so nobody types a report into a form that will refuse it. */

type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "saved"; at: string | null }
  | { kind: "failed"; message: string };

type Form = {
  accomplishments: string;
  challenges: string;
  plans: string;
  rows: KpiRowInput[];
  attachments: Attachment[];
  taggedMembershipIds: string[];
  location: ReportLocation | null;
};

type Counts = Record<"accomplishments" | "challenges" | "plans", number>;

function emptyForm(rows: KpiTemplateRow[]): Form {
  return {
    accomplishments: "",
    challenges: "",
    plans: "",
    rows: rows.map((field, index) => ({
      ...field,
      id: `row-${index}`,
      raw: "",
    })),
    attachments: [],
    taggedMembershipIds: [],
    location: null,
  };
}

const debounceMs = 1500;

/** @info - The body of a draft save: content only, never ids or clocks. */
function contentOf(draft: ReportDraft): DraftContent {
  return {
    accomplishments: draft.accomplishments,
    challenges: draft.challenges,
    plans: draft.plans,
    kpis: draft.kpis,
    attachments: savedAttachments(draft.attachments),
    taggedMembershipIds: draft.taggedMembershipIds,
    location: draft.location,
  };
}

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
});

/** The editor stores HTML, so generated text becomes one escaped paragraph. */
function wrap(text: string): string {
  if (text.trim() === "") return "";
  return `<p>${text.replace(/</g, "&lt;").replace(/>/g, "&gt;")}</p>`;
}

const SECTION_LABEL: Record<
  "accomplishments" | "challenges" | "plans",
  string
> = {
  accomplishments: "Accomplishments",
  challenges: "Challenges",
  plans: "Next plans",
};

function draftFromForm(form: Form, base: ReportDraft): ReportDraft {
  const normalised = normaliseKpiRows(form.rows);
  return {
    ...base,
    accomplishments: form.accomplishments,
    challenges: form.challenges,
    plans: form.plans,
    kpis: normalised.ok ? normalised.kpis : base.kpis,
    attachments: form.attachments,
    taggedMembershipIds: form.taggedMembershipIds,
    location: form.location,
    updatedAt: new Date().toISOString(),
  };
}

function DraftWithAi({
  gate: state,
  busy,
  onDraft,
  pending,
  onReplace,
  onKeep,
  notice,
}: {
  gate: { allowed: boolean; reason: string | null };
  busy: boolean;
  onDraft: () => void;
  pending: boolean;
  onReplace: () => void;
  onKeep: () => void;
  notice: string | null;
}) {
  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={onDraft}
        disabled={!state.allowed || busy}
        title={state.reason ?? undefined}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-hairline px-3 text-[12.5px] text-ink/75 disabled:opacity-40"
      >
        <HugeiconsIcon icon={SparklesIcon} className="size-3.5" />
        {busy ? "Drafting…" : "Draft with AI"}
      </button>

      {state.allowed ? null : (
        <p className="mt-1 text-[11.5px] text-ink/50">{state.reason}</p>
      )}

      {pending ? (
        <div className="mt-2 rounded-md border border-hairline bg-surface-muted px-3 py-2">
          <p className="text-[12.5px] text-ink">
            The suggestion would replace text you typed. Replace it?
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onKeep}
              className="min-h-9 rounded-md border border-hairline px-3 text-[12px] text-ink/70"
            >
              Keep my text
            </button>
            <button
              type="button"
              onClick={onReplace}
              className="min-h-9 rounded-md bg-ink px-3 text-[12px] text-surface"
            >
              Replace
            </button>
          </div>
        </div>
      ) : null}

      {notice ? (
        <p className="mt-1 text-[11.5px] text-ink/55">{notice}</p>
      ) : null}
    </div>
  );
}

function formFromDraft(draft: ReportDraft): Form {
  return {
    accomplishments: draft.accomplishments,
    challenges: draft.challenges,
    plans: draft.plans,
    rows: draft.kpis.map((kpi, index) => ({
      id: `row-${index}-${kpi.name}`,
      name: kpi.name,
      unit: kpi.unit,
      raw: kpi.value === null ? "" : String(kpi.value),
    })),
    attachments: draft.attachments,
    taggedMembershipIds: draft.taggedMembershipIds,
    location: draft.location,
  };
}

function countsOf(form: Form): Counts {
  return {
    accomplishments: htmlToText(form.accomplishments).length,
    challenges: htmlToText(form.challenges).length,
    plans: htmlToText(form.plans).length,
  };
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function SubmitReport() {
  const { membership, workspace, user } = useShell();
  const router = useRouter();

  const [form, setForm] = useState<Form>(() => emptyForm([]));
  const [period, setPeriod] = useState<ReportingPeriod | null>(null);
  const [loadState, setLoadState] = useState<
    | { kind: "loading" }
    | { kind: "ready" }
    | { kind: "failed"; message: string }
  >({ kind: "loading" });
  const [ownSubmitted, setOwnSubmitted] = useState<Report[]>([]);
  const [reloadTick, setReloadTick] = useState(0);
  const [drafting, setDrafting] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [pendingSuggestion, setPendingSuggestion] = useState<Suggestion | null>(
    null,
  );

  const draftGate = gate({
    plan: workspace.plan,
    aiEnabled: workspace.aiFeatures,
  });

  /** Sections arrive as text; the editor stores markup, so a paragraph is the safe shape. */
  const applySuggestion = (suggestion: Suggestion) => {
    setForm((current) => ({
      ...current,
      accomplishments: wrap(suggestion.accomplishments),
      challenges: wrap(suggestion.challenges),
      plans: wrap(suggestion.plans),
    }));
  };
  const [counts, setCounts] = useState<Counts>({
    accomplishments: 0,
    challenges: 0,
    plans: 0,
  });
  const [base, setBase] = useState<ReportDraft | null>(null);
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [problems, setProblems] = useState<DraftProblem[]>([]);
  const [kpiProblems, setKpiProblems] = useState<KpiProblem[]>([]);
  const [banner, setBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [colleagueQuery, setColleagueQuery] = useState("");
  const [colleagueResults, setColleagueResults] = useState<Colleague[] | null>(
    null,
  );
  const [colleagueNotice, setColleagueNotice] = useState<string | null>(null);
  const [geo, setGeo] = useState<"idle" | "asking" | "denied" | "failed">(
    "idle",
  );
  const [editTarget, setEditTarget] = useState<Report | null>(null);
  const [textToCopy, setTextToCopy] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pending = useRef<Form | null>(null);
  const kpiRef = useRef<HTMLDivElement | null>(null);

  const openPeriod = useMemo(() => {
    if (!period) return false;
    const now = Date.now();
    const closesAt = Date.parse(period.dueAt) + SUBMISSION_WINDOW_MS;
    return now >= Date.parse(period.startsAt) && now <= closesAt;
  }, [period]);

  const hidden = useMemo(
    () =>
      typeof window === "undefined"
        ? []
        : hiddenReportIds(window.localStorage, membership.id),
    [membership.id],
  );

  /**
   * Already submitted is a fact about this Membership's own Reports, and it respects the
   * hidden set: deleting a Report frees the period, so there is never a link to a Report
   * the page would then call not found.
   */
  const ownVisible = ownSubmitted.filter(
    (report) => !hidden.includes(report.id),
  );
  const alreadySubmitted = openPeriod && ownVisible.length > 0;

  const blocked = useMemo(() => {
    if (membership.role === "admin") {
      return {
        title: "Admins monitor Reports",
        body: "Workspace Admins review Reports and don't submit them. Open Review to see what is waiting.",
      };
    }
    if (!openPeriod) {
      return {
        title: "No report is open",
        body: `The ${(period?.label ?? "current").toLowerCase()} period is closed. The next one opens on a schedule the Workspace sets.`,
      };
    }
    if (workspace.readOnly) {
      return {
        title: "This Workspace is read-only",
        body: "Reports can be read but not written while the Workspace is read-only.",
      };
    }
    if (membership.space === null) {
      return {
        title: "This Workspace is still being set up",
        body: "You are not in a Space yet, so a Report has nowhere to go. A Workspace Admin can add you to one.",
      };
    }
    return null;
  }, [
    membership.role,
    membership.space,
    openPeriod,
    period,
    workspace.readOnly,
  ]);

  useEffect(() => {
    let alive = true;
    void reloadTick;
    const run = async () => {
      setLoadState({ kind: "loading" });
      const [open, spaces] = await Promise.all([
        reportsApi.currentPeriod(workspace.id),
        members.listSpaces(workspace.id),
      ]);
      if (!alive) return;
      if (!open.ok) {
        setLoadState({ kind: "failed", message: open.message });
        return;
      }
      const rows =
        (spaces.ok
          ? spaces.data.find((space) => space.id === membership.spaceId)
              ?.kpiTemplate
          : undefined) ?? [];
      const [draft, own] = await Promise.all([
        reportsApi.draft(open.data.id),
        reportsApi.myReports(workspace.id, { periodId: open.data.id }),
      ]);
      if (!alive) return;
      if (!draft.ok) {
        setLoadState({ kind: "failed", message: draft.message });
        return;
      }

      // A handoff is consumed once; a second visit is the ordinary form.
      const handoff = takeHandoff(window.localStorage, membership.id);
      const target = handoff ? await reportsApi.one(handoff) : null;
      if (!alive) return;
      setPeriod(open.data);
      setOwnSubmitted(
        own.ok
          ? own.data.filter((report) => report.submissionStatus !== "draft")
          : [],
      );

      if (target?.ok) {
        setEditTarget(target.data);
        const copy = readEditCopy(
          window.localStorage,
          membership.id,
          target.data.id,
        );
        const startForm = copy
          ? formFromDraft(copy)
          : formFromDraft(target.data);
        setBase(copy ?? target.data);
        setForm(startForm);
        setCounts(countsOf(startForm));
        if (copy) setSave({ kind: "saved", at: null });
        setLoadState({ kind: "ready" });
        return;
      }

      const existing = draft.data;
      const fresh: ReportDraft = {
        id: "",
        periodId: open.data.id,
        authorMembershipId: membership.id,
        accomplishments: "",
        challenges: "",
        plans: "",
        kpis: rows.map((field) => ({ ...field, value: null })),
        attachments: [],
        taggedMembershipIds: [],
        location: null,
        submissionStatus: "draft",
        reviewStatus: "pending",
        updatedAt: new Date().toISOString(),
      };
      const nextForm = existing ? formFromDraft(existing) : emptyForm(rows);
      setBase(existing ?? fresh);
      setForm(nextForm);
      setCounts(countsOf(nextForm));
      if (existing) setSave({ kind: "saved", at: existing.updatedAt });
      setLoadState({ kind: "ready" });
    };
    void run();
    return () => {
      alive = false;
    };
  }, [membership.id, membership.spaceId, reloadTick, workspace.id]);

  const persist = useCallback(
    async (next: Form) => {
      if (!base) return;
      const merged = draftFromForm(next, base);
      if (editTarget) {
        const result = writeEditCopy(
          window.localStorage,
          membership.id,
          editTarget.id,
          merged,
        );
        setBase(merged);
        setSave(
          result.ok
            ? { kind: "saved", at: null }
            : { kind: "failed", message: result.message },
        );
        return;
      }
      if (!period) return;
      /* @info - Saved is said only after the server answered; a failure keeps the text. */
      const result = await reportsApi.saveDraft(period.id, contentOf(merged));
      if (!result.ok) {
        setSave({ kind: "failed", message: result.message });
        return;
      }
      setBase({ ...merged, id: result.data.id });
      setSave({ kind: "saved", at: result.data.updatedAt });
    },
    [base, editTarget, membership.id, period],
  );

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (pending.current) {
      void persist(pending.current);
      pending.current = null;
    }
  }, [persist]);

  const update = useCallback(
    (patch: Partial<Form> | ((current: Form) => Partial<Form>)) => {
      setForm((current) => {
        const next = {
          ...current,
          ...(typeof patch === "function" ? patch(current) : patch),
        };
        pending.current = next;
        setSave({ kind: "saving" });
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => {
          timer.current = null;
          void persist(next);
          pending.current = null;
        }, debounceMs);
        return next;
      });
    },
    [persist],
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [flush]);

  /* @info - Sign, then PUT straight to the bucket. Progress is shown on the row and never saved;
   * only the finished file (with its key) goes into the draft. */
  const uploadFile = useCallback(
    async (file: File, localId: string) => {
      const patch = (change: Partial<Attachment>, save: boolean) => {
        const apply = (current: Form): Partial<Form> => ({
          attachments: current.attachments.map((a) =>
            a.localId === localId ? { ...a, ...change } : a,
          ),
        });
        if (save) update(apply);
        else setForm((current) => ({ ...current, ...apply(current) }));
      };
      const fail = (message: string) =>
        patch({ progress: undefined, error: message }, false);
      const signed = await reportsApi.presignAttachment(file);
      if (!signed.ok) return fail(signed.message);
      const sent = await putWithProgress(
        signed.data.uploadUrl,
        file,
        (progress) => patch({ progress }, false),
      );
      if (!sent.ok) return fail(sent.message);
      patch(
        { progress: undefined, uploaded: true, key: signed.data.key },
        true,
      );
    },
    [update],
  );

  const focusFirst = useCallback((field: FieldId) => {
    const selector =
      field === "kpis"
        ? null
        : `[aria-label="${SECTION_LABEL[field as keyof Counts]}"]`;
    const target = selector
      ? document.querySelector<HTMLElement>(selector)
      : kpiRef.current;
    target?.focus();
    target?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, []);

  const onSubmit = useCallback(async () => {
    if (submitting || !base || !period) return;
    setBanner(null);
    if (form.attachments.some((a) => a.progress !== undefined)) {
      setBanner("Wait for the files to finish uploading.");
      return;
    }

    const normalised = normaliseKpiRows(form.rows);
    if (!normalised.ok) {
      setKpiProblems(normalised.problems);
      setProblems([]);
      focusFirst("kpis");
      return;
    }
    setKpiProblems([]);

    const candidate: ReportDraft = {
      ...draftFromForm(form, base),
      submissionStatus: submissionStatusFor(period, new Date().toISOString()),
    };
    const blockers = submitBlockers(candidate);
    if (blockers.length > 0) {
      setProblems(blockers);
      focusFirst(blockers[0].field);
      return;
    }
    setProblems([]);

    setSubmitting(true);

    if (editTarget) {
      // The window is checked again here: it can close between pressing Edit and saving.
      const saved = await saveReport(
        window.localStorage,
        membership.id,
        editTarget,
        candidate,
        new Date().toISOString(),
      );
      if (!saved.success) {
        setBanner(saved.error.message);
        setTextToCopy(
          [
            htmlToText(form.accomplishments),
            htmlToText(form.challenges),
            htmlToText(form.plans),
          ]
            .filter(Boolean)
            .join("\n\n"),
        );
        setSubmitting(false);
        return;
      }
      clearEditCopy(window.localStorage, membership.id, editTarget.id);
      router.push(`/dashboard/reports/${editTarget.id}`);
      return;
    }

    /* @info - The pending autosave is dropped: send saves the whole form itself. */
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    pending.current = null;

    const result = await reportsApi.send(period.id, contentOf(candidate));
    if (!result.ok) {
      setBanner(result.message);
      setSubmitting(false);
      return;
    }

    try {
      window.sessionStorage.setItem(
        SUBMITTED_KEY,
        JSON.stringify({
          periodLabel: period.label,
          submissionStatus: result.data.submissionStatus,
          reportId: result.data.id,
        }),
      );
    } catch {
      /* @info - The confirmation is a nicety; blocked storage must not block the route. */
    }
    router.push("/dashboard");
  }, [
    base,
    editTarget,
    focusFirst,
    form,
    membership.id,
    period,
    router,
    submitting,
  ]);

  const setSection =
    (field: keyof Counts) => (html: string, characters: number) => {
      update({ [field]: html } as Partial<Form>);
      setCounts((current) => ({ ...current, [field]: characters }));
    };

  const captureLocation = () => {
    if (!navigator.geolocation) {
      setGeo("failed");
      return;
    }
    setGeo("asking");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        update({
          location: {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy,
          },
        });
        setGeo("idle");
      },
      (error) => {
        setGeo(error.code === error.PERMISSION_DENIED ? "denied" : "failed");
      },
      { timeout: 10_000 },
    );
  };

  const problemsFor = (field: FieldId) =>
    problems.filter((problem) => problem.field === field);

  const saveLabel =
    save.kind === "saving"
      ? "Saving"
      : save.kind === "saved"
        ? save.at
          ? `Saved at ${timeFormat.format(new Date(save.at))}`
          : "Saved"
        : save.kind === "failed"
          ? save.message
          : "";

  if (loadState.kind === "loading") {
    return (
      <Shell>
        <StateCard
          title="Loading your report"
          body="Checking the open period."
        />
      </Shell>
    );
  }

  if (loadState.kind === "failed") {
    return (
      <Shell>
        <div>
          <StateCard
            title="The report form could not load"
            body={loadState.message}
          />
          <Button
            type="button"
            onClick={() => setReloadTick((tick) => tick + 1)}
            className="mt-4 min-h-11 rounded-[10px] bg-[#111114] px-3.5 text-[13px] text-white dark:bg-white dark:text-[#111114]"
          >
            Try again
          </Button>
        </div>
      </Shell>
    );
  }

  if (blocked) {
    return (
      <Shell>
        <StateCard title={blocked.title} body={blocked.body} />
      </Shell>
    );
  }

  // An edit handoff bypasses this screen: the author is correcting a Report, not
  // starting a second one for the period.
  if (alreadySubmitted && !editTarget) {
    const first = ownVisible[0];
    const act = first
      ? primaryAction(
          first,
          {
            membershipId: membership.id,
            role: membership.role,
            space: membership.space,
          },
          SAMPLE_NOW,
          { workspaceReadOnly: workspace.readOnly },
        )
      : null;
    const addMore = act?.kind === "edit" || act?.kind === "resubmit";
    return (
      <Shell>
        <div>
          <StateCard
            title="Your report for this period is in"
            body={`${period?.label ?? "This period"} was submitted. Open it to see what a reviewer has said.`}
          />
          <Link
            href={`/dashboard/reports/${ownVisible[0]?.id ?? ""}`}
            className="mt-4 inline-flex min-h-11 items-center rounded-[10px] bg-[#111114] px-3.5 text-[13px] text-white dark:bg-white dark:text-[#111114]"
          >
            Open report
          </Link>
          {addMore ? (
            <button
              type="button"
              onClick={() => {
                /* @info - Same handoff the report page uses: the form reopens this report to add to it. */
                putHandoff(
                  window.localStorage,
                  membership.id,
                  ownVisible[0].id,
                );
                window.location.assign("/dashboard/reports/new");
              }}
              className="mt-4 ml-2 inline-flex min-h-11 items-center rounded-[10px] border border-hairline px-3.5 text-[13px] text-ink"
            >
              Submit another report
            </button>
          ) : null}
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <TopBarAction>
        <Button
          size="sm"
          onClick={onSubmit}
          disabled={submitting}
          className="hidden h-[34px] gap-1.5 rounded-[10px] bg-[#111114] px-3.5 text-[13px] text-white hover:bg-black md:inline-flex dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5]"
        >
          {submitting
            ? "Saving"
            : editTarget
              ? editTarget.reviewStatus === "rejected"
                ? "Resubmit"
                : "Save changes"
              : "Submit report"}
        </Button>
      </TopBarAction>

      <header className="flex flex-col gap-1.5">
        <p className="font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
          {period?.label}
        </p>
        <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
          {editTarget ? "Edit report" : "Submit report"}
        </h1>
        <p className="max-w-[60ch] font-light text-[#5b5d63] text-[14px] leading-[1.6] dark:text-[#a6a8ae]">
          Due{" "}
          {new Intl.DateTimeFormat("en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
            timeZone: workspace.timeZone,
          }).format(new Date(period?.dueAt ?? 0))}{" "}
          ({workspace.timeZone}).{" "}
          {editTarget
            ? "Nothing about the Report changes until you save."
            : `${user.name}, your draft saves as you type.`}
          <output aria-live="polite" className="ml-2 text-[13px]">
            {saveLabel}
          </output>
        </p>
      </header>

      {textToCopy ? (
        <div className="mt-3 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2">
          <p className="text-[13px] text-ink">
            Your text is still here. Copy it somewhere safe if you want to keep
            it.
          </p>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard
                .writeText(textToCopy)
                .then(() => setCopied(true));
            }}
            className="mt-2 min-h-11 rounded-xl border border-hairline px-3 text-[13px] text-ink"
          >
            {copied ? "Copied" : "Copy text"}
          </button>
        </div>
      ) : null}

      {banner ? (
        <p className="mt-4 rounded-xl border border-destructive/40 bg-destructive/10 px-3 py-2 text-[13px] text-ink">
          {banner}
        </p>
      ) : null}

      <DraftWithAi
        gate={draftGate}
        busy={drafting}
        onDraft={async () => {
          setDrafting(true);
          try {
            const proposal = await requestSuggestion({
              periodLabel: period?.label ?? "",
              spaceName: membership.space,
            });
            const typed = {
              accomplishments: form.accomplishments,
              challenges: form.challenges,
              plans: form.plans,
            };
            const merged = mergeDraft(typed, proposal);
            if (merged.needsConfirm) {
              setPendingSuggestion(proposal);
              setDraftNotice(
                "You have already written something. Say yes before it is replaced.",
              );
            } else {
              applySuggestion(merged.sections);
              setDraftNotice(
                "Drafted. Nothing is sent until you press the action below.",
              );
            }
            recordAudit(window.localStorage, membership.id, {
              at: new Date().toISOString(),
              actorMembershipId: membership.id,
              action: "draft.requested",
              target: period?.id ?? "",
              summary: "Drafting requested",
            });
          } catch {
            setDraftNotice("Drafting failed. Nothing changed.");
          } finally {
            setDrafting(false);
          }
        }}
        pending={pendingSuggestion !== null}
        onReplace={() => {
          if (!pendingSuggestion) return;
          applySuggestion(pendingSuggestion);
          setPendingSuggestion(null);
          setDraftNotice("Replaced with the suggestion.");
        }}
        onKeep={() => {
          setPendingSuggestion(null);
          setDraftNotice("Kept your text.");
        }}
        notice={draftNotice}
      />

      <form
        className="mt-6 flex flex-col gap-5"
        onBlur={flush}
        onSubmit={(event) => {
          event.preventDefault();
          void onSubmit();
        }}
      >
        <Section
          title="Accomplishments"
          hint={`At least ${ACCOMPLISHMENTS_MIN} characters.`}
          count={counts.accomplishments}
          problems={problemsFor("accomplishments")}
        >
          <RichTextSection
            label="Accomplishments"
            value={form.accomplishments}
            onChange={setSection("accomplishments")}
            onBlur={flush}
          />
        </Section>

        <Section
          title="Challenges"
          count={counts.challenges}
          problems={problemsFor("challenges")}
        >
          <RichTextSection
            label="Challenges"
            value={form.challenges}
            onChange={setSection("challenges")}
            onBlur={flush}
          />
        </Section>

        <Section
          title="Next plans"
          count={counts.plans}
          problems={problemsFor("plans")}
        >
          <RichTextSection
            label="Next plans"
            value={form.plans}
            onChange={setSection("plans")}
            onBlur={flush}
          />
        </Section>

        <Card title="KPIs">
          <div ref={kpiRef} tabIndex={-1} className="flex flex-col gap-2">
            {form.rows.length === 0 ? (
              <p className="text-[13px] text-ink/55">
                No KPIs are set for this Workspace.
              </p>
            ) : null}
            {form.rows.map((row, index) => {
              const problem = kpiProblems.find(
                (entry) => entry.index === index,
              );
              return (
                <div
                  key={row.id ?? `${row.name}-${index}`}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span className="min-h-11 w-full min-w-0 content-center rounded-lg bg-white px-3 dark:bg-[#212226] text-[13.5px] text-ink sm:w-auto sm:flex-1">
                    {row.name}
                  </span>
                  <input
                    aria-label={`${row.name || "KPI"} value`}
                    value={row.raw}
                    onChange={(event) => {
                      const rows = form.rows.map((entry, at) =>
                        at === index
                          ? { ...entry, raw: event.target.value }
                          : entry,
                      );
                      update({ rows });
                    }}
                    inputMode="decimal"
                    placeholder="Not provided"
                    className="min-h-11 w-28 rounded-lg border border-transparent bg-white px-3 dark:bg-[#212226] text-[13.5px] text-ink outline-none focus-visible:border-ink/40"
                  />
                  <span className="w-16 text-[12px] text-ink/60">
                    {row.unit}
                  </span>
                  {problem ? (
                    <p className="w-full text-[12px] text-destructive">
                      {problem.message}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Attachments">
          <p className="text-[12px] text-ink/60">
            Images, videos, PDFs, Office documents, CSV and text files, up to{" "}
            {ATTACHMENT_MAX_FILES} files. Files are 10 MB each, videos 100 MB.
          </p>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-hairline border-dashed px-3 py-3 text-[13px] text-ink/70 hover:bg-surface-muted">
            <HugeiconsIcon icon={File01Icon} className="size-4" />
            Add files
            <input
              type="file"
              multiple
              accept=".png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mov,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt"
              aria-label="Attach files"
              className="sr-only"
              onChange={(event) => {
                const chosen = Array.from(event.target.files ?? []);
                const accepted: Attachment[] = [];
                const refusals: string[] = [];
                for (const file of chosen) {
                  if (
                    form.attachments.length + accepted.length >=
                    ATTACHMENT_MAX_FILES
                  ) {
                    refusals.push(
                      `You can attach up to ${ATTACHMENT_MAX_FILES} files.`,
                    );
                    break;
                  }
                  const refusal = attachmentsRefusal(file);
                  if (refusal) {
                    refusals.push(`${file.name}: ${refusal}`);
                    continue;
                  }
                  const localId = `${Date.now()}-${accepted.length}-${file.name}`;
                  accepted.push({
                    name: file.name,
                    size: file.size,
                    type: file.type,
                    uploaded: false,
                    progress: 0,
                    localId,
                  });
                  void uploadFile(file, localId);
                }
                if (accepted.length > 0) {
                  update({ attachments: [...form.attachments, ...accepted] });
                }
                setBanner(refusals.length > 0 ? refusals.join(" ") : null);
                event.target.value = "";
              }}
            />
          </label>
          {form.attachments.length > 0 ? (
            <ul className="mt-3 flex list-none flex-col gap-2 p-0">
              {form.attachments.map((file, index) => (
                <li
                  key={`${file.name}-${index}`}
                  className="flex items-center gap-3 rounded-xl bg-white px-3 dark:bg-[#212226] py-2"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#f6f7f9] text-ink/60 dark:bg-[#2a2b30]">
                    <HugeiconsIcon icon={File01Icon} className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] text-ink">
                      {file.name}
                    </span>
                    <span className="block text-[11.5px] text-ink/50">
                      {file.error
                        ? file.error
                        : file.progress !== undefined
                          ? `${formatSize(file.size)} · Uploading ${file.progress}%`
                          : `${formatSize(file.size)} · Uploaded`}
                    </span>
                    {file.progress !== undefined ? (
                      <span
                        role="progressbar"
                        aria-valuenow={file.progress}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="mt-1 block h-1 overflow-hidden rounded-full bg-ink/10"
                      >
                        <span
                          className="block h-full bg-[#257de0] transition-[width]"
                          style={{ width: `${file.progress}%` }}
                        />
                      </span>
                    ) : null}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove ${file.name}`}
                    onClick={() =>
                      update({
                        attachments: form.attachments.filter(
                          (_, at) => at !== index,
                        ),
                      })
                    }
                    className="size-11 shrink-0 text-ink/45"
                  >
                    <HugeiconsIcon icon={Delete02Icon} className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}
        </Card>

        <Card title="Colleagues">
          <p className="text-[12px] text-ink/60">
            Tag up to {COLLEAGUE_CAP} people. Search by name.
          </p>
          <div className="mt-2 flex gap-2">
            <input
              value={colleagueQuery}
              onChange={(event) => setColleagueQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  runSearch();
                }
              }}
              aria-label="Search colleagues"
              placeholder="Type a name"
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-transparent bg-white px-3 dark:bg-[#212226] text-[13.5px] text-ink outline-none focus-visible:border-ink/40"
            />
            <Button
              type="button"
              onClick={runSearch}
              className="min-h-11 gap-1.5 rounded-[10px] bg-[#111114] px-3.5 text-white dark:bg-white dark:text-[#111114]"
            >
              <HugeiconsIcon icon={Search01Icon} className="size-4" />
              Search
            </Button>
          </div>
          {colleagueNotice ? (
            <p className="mt-2 text-[12px] text-warning">{colleagueNotice}</p>
          ) : null}
          {colleagueResults === null ? (
            <p className="mt-2 text-[12px] text-ink/50">
              Nobody is listed until you search.
            </p>
          ) : colleagueResults.length === 0 ? (
            <p className="mt-2 text-[12px] text-ink/50">
              No colleague matches that name.
            </p>
          ) : (
            <ul className="mt-2 flex list-none flex-col gap-1 p-0">
              {colleagueResults.map((person) => {
                const selected = form.taggedMembershipIds.includes(
                  person.membershipId,
                );
                return (
                  <li key={person.membershipId}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        const result = selectColleague(
                          form.taggedMembershipIds,
                          person.membershipId,
                        );
                        setColleagueNotice(result.message ?? null);
                        if (!result.message) {
                          update({ taggedMembershipIds: result.ids });
                        }
                      }}
                      className={cn(
                        "flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-2.5 text-left text-[13px]",
                        selected
                          ? "bg-ink/[0.06] text-ink"
                          : "text-ink/70 hover:bg-surface-muted",
                      )}
                    >
                      <span className="truncate">
                        {person.name}
                        {membership.role === "admin" ? (
                          <span className="ml-2 text-[12px] text-ink/50">
                            {person.email}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-[12px] text-ink/50">
                        {person.space}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {form.taggedMembershipIds.length > 0 ? (
            <ul className="mt-3 flex list-none flex-wrap gap-1.5 p-0">
              {form.taggedMembershipIds.map((id) => {
                const person = COLLEAGUES.find(
                  (entry) => entry.membershipId === id,
                );
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() =>
                        update({
                          taggedMembershipIds: removeColleague(
                            form.taggedMembershipIds,
                            id,
                          ),
                        })
                      }
                      className="min-h-11 rounded-full bg-surface-muted px-3 text-[12.5px] text-ink"
                    >
                      {person?.name ?? id} ×
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </Card>

        {workspace.locationTagging ? (
          <Card title="Location">
            <p className="text-[12px] text-ink/60">
              Optional. Your browser asks for permission once, and the
              coordinates stay on this device in this build.
            </p>
            {form.location ? (
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <span className="tabular-nums text-[13px] text-ink">
                  {form.location.latitude.toFixed(5)},{" "}
                  {form.location.longitude.toFixed(5)}
                </span>
                <span className="text-[12px] text-ink/50">
                  within {Math.round(form.location.accuracy)} m
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => update({ location: null })}
                  className="min-h-11 text-[13px] text-ink/70"
                >
                  Remove location
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                onClick={captureLocation}
                disabled={geo === "asking"}
                className="mt-3 min-h-11 gap-2 rounded-[10px] bg-[#111114] px-3.5 text-white dark:bg-white dark:text-[#111114]"
              >
                <HugeiconsIcon icon={Location01Icon} className="size-4" />
                {geo === "asking"
                  ? "Getting your location"
                  : "Share my location"}
              </Button>
            )}
            {geo === "denied" ? (
              <p className="mt-2 text-[12.5px] text-destructive">
                Location permission was refused. You can still submit without
                it.
              </p>
            ) : null}
            {geo === "failed" ? (
              <p className="mt-2 text-[12.5px] text-destructive">
                Your location could not be read on this device.
              </p>
            ) : null}
          </Card>
        ) : null}

        {/* The same action again at the end of the page, as wide as the cards above it. */}
        <Button
          onClick={onSubmit}
          disabled={submitting}
          className="h-12 w-full rounded-xl bg-[#111114] text-[15px] text-white dark:bg-white dark:text-[#111114]"
        >
          {submitting
            ? "Saving"
            : editTarget
              ? editTarget.reviewStatus === "rejected"
                ? "Resubmit"
                : "Save changes"
              : "Submit report"}
        </Button>
      </form>
    </Shell>
  );

  function runSearch() {
    const needle = colleagueQuery.trim().toLowerCase();
    if (needle === "") {
      setColleagueResults(COLLEAGUES.slice(0, 6));
      return;
    }
    setColleagueResults(
      COLLEAGUES.filter((person) =>
        person.name.toLowerCase().includes(needle),
      ).slice(0, 6),
    );
  }
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <SpacePanel>
      <div className="mx-auto w-full max-w-[860px]">{children}</div>
    </SpacePanel>
  );
}

function StateCard({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-bold text-[22px] text-ink leading-[1.2] tracking-[-0.02em]">
        {title}
      </h1>
      <p className="max-w-[60ch] text-[14px] text-ink/60 leading-[1.6]">
        {body}
      </p>
    </div>
  );
}

function Card({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
      <h2 className="text-[17px]">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Section({
  title,
  hint,
  count,
  problems,
  children,
}: {
  title: string;
  hint?: string;
  count: number;
  problems: DraftProblem[];
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <h2 className="text-[17px]">{title}</h2>
          {hint ? (
            <p className="mt-0.5 font-light text-[#5b5d63] text-[13.5px] dark:text-[#a6a8ae]">
              {hint}
            </p>
          ) : null}
        </div>
        <span
          className={cn(
            "tabular-nums text-[12px]",
            sectionTone(count) === "warning" ? "text-warning" : "text-ink/45",
          )}
        >
          {count} / 5,000
        </span>
      </div>
      <div className="mt-3">
        {children}
        {problems.map((problem) => (
          <p
            key={problem.message}
            className="mt-2 text-[12.5px] text-destructive"
          >
            {problem.message}
          </p>
        ))}
      </div>
    </section>
  );
}
