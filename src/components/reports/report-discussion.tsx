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

  const initials = (name: string) =>
    name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  const Avatar = ({ id }: { id: string }) => (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center rounded-xl bg-[#5558f0] text-[12.5px] text-white"
    >
      {initials(nameOf(id))}
    </span>
  );

  return (
    <section className="rounded-2xl bg-[#f6f7f9] p-5 dark:bg-[#2a2b30]">
      <header>
        <h2 className="text-[17px]">
          Discussion
          {threads.length > 0 ? (
            <span className="ml-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
              {threads.length} {threads.length === 1 ? "thread" : "threads"}
            </span>
          ) : null}
        </h2>
        <p className="mt-0.5 font-light text-[#5b5d63] text-[13.5px] dark:text-[#a6a8ae]">
          {isAuthor
            ? "A reviewer starts a thread. You reply here."
            : "You can start a thread. The author replies."}
        </p>
      </header>

      <div className="mt-4 flex flex-col gap-3">
        {threads.map((thread) => (
          <article
            key={thread.opener.id}
            className="rounded-2xl bg-white p-4 dark:bg-[#212226]"
          >
            <div className="flex items-start gap-3">
              <Avatar id={thread.opener.authorMembershipId} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px]">
                  {nameOf(thread.opener.authorMembershipId)}
                  <span className="ml-2 font-light text-[#5b5d63] text-[12.5px] dark:text-[#a6a8ae]">
                    {thread.opener.at.slice(0, 10)}
                  </span>
                </p>
                <p className="mt-1 whitespace-pre-line text-[14.5px] leading-[1.65] [overflow-wrap:anywhere]">
                  {thread.opener.body}
                </p>
              </div>
            </div>

            {thread.replies.map((reply) => (
              <div
                key={reply.id}
                className="mt-3 ml-6 flex items-start gap-3 rounded-xl bg-[#f6f7f9] p-3 dark:bg-[#2a2b30]"
              >
                <Avatar id={reply.authorMembershipId} />
                <div className="min-w-0 flex-1">
                  <p className="text-[14px]">
                    {nameOf(reply.authorMembershipId)}
                    <span className="ml-2 font-light text-[#5b5d63] text-[12.5px] dark:text-[#a6a8ae]">
                      {reply.at.slice(0, 10)}
                    </span>
                  </p>
                  <p className="mt-1 whitespace-pre-line text-[14.5px] leading-[1.65] [overflow-wrap:anywhere]">
                    {reply.body}
                  </p>
                </div>
              </div>
            ))}
          </article>
        ))}

        {threads.length === 0 ? (
          <p className="rounded-2xl bg-white px-4 py-7 text-center font-light text-[#5b5d63] text-[14px] dark:bg-[#212226] dark:text-[#a6a8ae]">
            No discussion yet.
          </p>
        ) : null}
      </div>

      {guard.allowed ? (
        <div className="mt-4">
          <label className="block text-[13.5px]" htmlFor="comment-body">
            {isAuthor ? "Reply" : "Start a thread"}
          </label>
          <textarea
            id="comment-body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={3}
            className="mt-1.5 w-full rounded-xl border border-transparent bg-white px-3.5 py-2.5 text-[14.5px] outline-none focus-visible:border-[#5558f0] dark:bg-[#212226]"
          />
          {problem ? (
            <p role="alert" className="mt-1 text-[13px] text-destructive">
              {problem}
            </p>
          ) : null}
          <Button
            variant="blue"
            disabled={!guard.allowed || posting}
            title={guard.reason ?? undefined}
            onClick={() => void post()}
            className="mt-3 h-10 px-4 text-[13.5px]"
          >
            {posting ? "Posting" : "Post comment"}
          </Button>
          {guard.reason ? (
            <p className="mt-1 font-light text-[12px] opacity-60">
              {guard.reason}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
