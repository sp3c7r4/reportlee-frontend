"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Monogram } from "@/components/brand/monogram";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth";
import {
  type InvitationLookup,
  type InvitationPreview,
  invitations,
  rememberInvite,
  rememberInvitedEmail,
} from "@/lib/invitations";
import { me } from "@/lib/me";
import { browserStorage, hasSession } from "@/lib/tokens";

type State =
  | { kind: "loading" }
  | { kind: "signed-out"; lookup: InvitationLookup | null }
  | { kind: "ready"; preview: InvitationPreview }
  | { kind: "accepting"; preview: InvitationPreview }
  | { kind: "failed"; message: string };

const ROLE: Record<InvitationPreview["role"], string> = {
  staff: "Staff",
  head: "Head of Space",
  admin: "Admin",
};

/**
 * @info - The page asks the server what the link is for. It decides nothing: whether the
 * token is valid, expired, or meant for another email is the server's answer, shown as given.
 * The token leaves the address bar once read, so it does not stay in history.
 */
export function InviteAccept({ token }: { token: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    window.history.replaceState(null, "", "/invite");
    if (!hasSession(browserStorage())) {
      rememberInvite(browserStorage(), token);
      let live = true;
      /* @info - A dead link still shows the plain sign-in and sign-up choice, and the server's
         refusal comes when they accept. The lookup only adds the address and the right button. */
      void invitations.lookup(token).then((result) => {
        if (!live) return;
        if (result.ok)
          rememberInvitedEmail(browserStorage(), result.data.email);
        setState({
          kind: "signed-out",
          lookup: result.ok ? result.data : null,
        });
      });
      return () => {
        live = false;
      };
    }
    let alive = true;
    void invitations.preview(token).then((result) => {
      if (!alive) return;
      setState(
        result.ok
          ? { kind: "ready", preview: result.data }
          : { kind: "failed", message: result.message },
      );
    });
    return () => {
      alive = false;
    };
  }, [token]);

  const accept = useCallback(async () => {
    if (state.kind !== "ready") return;
    const { preview } = state;
    setState({ kind: "accepting", preview });
    const result = await invitations.accept(token);
    if (!result.ok) {
      setState({ kind: "failed", message: result.message });
      return;
    }
    await me.setLastWorkspace(result.data.workspace.id);
    router.replace("/dashboard");
  }, [router, state, token]);

  /* @info - The link may be for another address. Keep the token so signing in with the right one returns here. */
  const switchAccount = useCallback(async () => {
    rememberInvite(browserStorage(), token);
    await signOut();
    window.location.assign("/login");
  }, [token]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 py-12">
      <Monogram className="-mb-1 size-10 self-start rounded-lg" />
      {state.kind === "loading" ? (
        <p className="text-[14px] text-ink/60">Checking your invitation.</p>
      ) : null}

      {state.kind === "signed-out" ? (
        <>
          <h1 className="font-bold text-[24px] text-ink">
            {state.lookup
              ? `Join ${state.lookup.workspaceName}`
              : "You are invited"}
          </h1>
          <p className="-mt-2 text-[14px] text-ink/60 leading-[1.6]">
            {state.lookup
              ? `You are invited as ${ROLE[state.lookup.role]}${state.lookup.spaceName ? ` in ${state.lookup.spaceName}` : ""}. The invitation was sent to ${state.lookup.email}. ${state.lookup.accountExists ? "Sign in to accept it." : "Create your account to accept it."}`
              : "Sign in or create an account with the email address the invitation was sent to, and you will come straight back here."}
          </p>
          <div className="flex flex-wrap gap-2">
            {!state.lookup || state.lookup.accountExists ? (
              <Link
                href="/login"
                className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-[13px] text-surface"
              >
                Sign in
              </Link>
            ) : null}
            {!state.lookup || !state.lookup.accountExists ? (
              <Link
                href="/signup"
                className={
                  state.lookup
                    ? "inline-flex min-h-11 items-center rounded-xl bg-ink px-4 text-[13px] text-surface"
                    : "inline-flex min-h-11 items-center rounded-xl border border-hairline px-4 text-[13px] text-ink"
                }
              >
                Create an account
              </Link>
            ) : null}
          </div>
        </>
      ) : null}

      {state.kind === "ready" || state.kind === "accepting" ? (
        <>
          <h1 className="font-bold text-[24px] text-ink">
            Join {state.preview.workspaceName}
          </h1>
          <p className="-mt-2 text-[14px] text-ink/60 leading-[1.6]">
            You are invited as {ROLE[state.preview.role]}
            {state.preview.spaceName ? ` in ${state.preview.spaceName}` : ""}.
            This invitation is for {state.preview.email}.
          </p>
          <Button
            type="button"
            onClick={accept}
            disabled={state.kind === "accepting"}
            className="min-h-11 self-start rounded-xl bg-ink px-4 text-[13px] text-surface"
          >
            {state.kind === "accepting" ? "Joining" : "Accept invitation"}
          </Button>
        </>
      ) : null}

      {state.kind === "failed" ? (
        <>
          <h1 className="font-bold text-[24px] text-ink">
            This invitation did not work
          </h1>
          <p
            role="alert"
            className="-mt-2 text-[14px] text-ink/60 leading-[1.6]"
          >
            {state.message}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              onClick={switchAccount}
              className="min-h-11 rounded-xl bg-ink px-4 text-[13px] text-surface"
            >
              Sign out and use another account
            </Button>
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center rounded-xl border border-hairline px-4 text-[13px] text-ink"
            >
              Go to the dashboard
            </Link>
          </div>
        </>
      ) : null}
    </main>
  );
}
