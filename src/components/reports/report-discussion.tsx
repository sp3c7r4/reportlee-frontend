"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CO_LEAGUE_ROSTER } from "@/data/members";
import type { Report } from "@/data/reports";
import type { DiscussionViewer } from "@/lib/discussion";
import { canComment, threadsFor } from "@/lib/discussion";

/**
 * The conversation on one Report. A reviewer opens a thread; the author replies. Bodies are
 * text, never markup. A comment appears only after the server stored it: `onPost` answers
 * with the server's message when it was refused, and the text stays in the box.
 */
export function ReportDiscussion({
  report,
  viewer,
  readOnly,
  names,
  onPost,
}: {
  report: Report;
  viewer: DiscussionViewer;
  readOnly: boolean;
  /** Author names by Membership id, as the server sent them. */
  names: Record<string, string>;
  /** Resolves to null when stored, or to the reason it was not. */
  onPost: (body: string) => Promise<string | null>;
}) {
  const [body, setBody] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [posting, setPosting] = useState(false);

  const threads = threadsFor(report, CO_LEAGUE_ROSTER);
  const nameOf = (membershipId: string) => names[membershipId] ?? "A colleague";

  const guard = canComment({ report, viewer, readOnly });
  const isAuthor = report.authorMembershipId === viewer.membershipId;

  useEffect(() => {
    void report.id;
    setBody("");
    setProblem(null);
  }, [report.id]);

  const post = async () => {
    if (body.trim() === "") {
      setProblem("Write something before posting.");
      return;
    }
    setPosting(true);
    const refusal = await onPost(body.trim());
    setPosting(false);
    if (refusal) {
      setProblem(refusal);
      return;
    }
    setBody("");
    setProblem(null);
  };

  return (
    <section className="rounded-xl border border-hairline bg-surface-alt">
      <header className="border-hairline border-b px-5 py-3.5">
        <h2 className="font-bold text-[14px] text-ink">Discussion</h2>
        <p className="mt-0.5 text-[12.5px] text-ink/55">
          {isAuthor
            ? "A reviewer starts a thread. You reply here."
            : "You can start a thread. The author replies."}
        </p>
      </header>

      <div className="flex flex-col gap-3 px-5 pt-4">
        {threads.map((thread) => (
          <article
            key={thread.opener.id}
            className="rounded-lg border border-hairline bg-surface p-3.5"
          >
            <p className="text-[12px] text-ink/50">
              {nameOf(thread.opener.authorMembershipId)} ·{" "}
              {thread.opener.at.slice(0, 10)}
            </p>
            <p className="mt-1 whitespace-pre-line text-[13.5px] text-ink/85 leading-[1.65]">
              {thread.opener.body}
            </p>

            {thread.replies.map((reply) => (
              <div
                key={reply.id}
                className="mt-3 border-hairline border-l-2 pl-3"
              >
                <p className="text-[12px] text-ink/50">
                  {nameOf(reply.authorMembershipId)} · {reply.at.slice(0, 10)}
                </p>
                <p className="mt-1 whitespace-pre-line text-[13.5px] text-ink/85 leading-[1.65]">
                  {reply.body}
                </p>
              </div>
            ))}
          </article>
        ))}

        {threads.length === 0 ? (
          <p className="rounded-lg border border-hairline border-dashed px-3.5 py-5 text-center text-[13px] text-ink/55">
            No discussion yet.
          </p>
        ) : null}
      </div>

      {guard.allowed || !isAuthor ? (
        <div className="px-5 pt-4 pb-5">
          <label
            className="block font-medium text-[12.5px] text-ink/70"
            htmlFor="comment-body"
          >
            {isAuthor ? "Reply" : "Start a thread"}
          </label>
          <textarea
            id="comment-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            className="mt-1 w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-[13.5px] text-ink outline-none focus-visible:border-ink/40"
          />
          {problem ? (
            <p role="alert" className="mt-1 text-[12.5px] text-destructive">
              {problem}
            </p>
          ) : null}
          <Button
            disabled={!guard.allowed || posting}
            title={guard.reason ?? undefined}
            onClick={() => void post()}
            className="mt-2 min-h-11 rounded-md bg-ink px-3 text-[12.5px] text-surface"
          >
            {posting ? "Posting" : "Post comment"}
          </Button>
          {guard.reason ? (
            <p className="mt-1 text-[11.5px] text-ink/45">{guard.reason}</p>
          ) : null}
        </div>
      ) : (
        <div className="pb-4" />
      )}
    </section>
  );
}
