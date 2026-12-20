"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { AuthSubmit } from "@/components/auth/auth-submit";
import { FormAlert } from "@/components/auth/form-alert";
import { adminAuth } from "@/lib/admin/auth";

type Step = { kind: "password" } | { kind: "code"; token: string };

/**
 * Operator sign-in: password, then the code sent by email. The first step never says whether the email, the
 * password or the role was wrong, so a person who is not an operator learns nothing here.
 */
export function AdminLogin() {
  const router = useRouter();
  const ended = useSearchParams().get("ended") === "1";
  const [step, setStep] = useState<Step>({ kind: "password" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onPassword(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setPending(true);
    const result = await adminAuth.login(email.trim(), password);
    setPending(false);
    if (!result.ok) return setError(result.message);
    setStep({ kind: "code", token: result.data.challengeToken });
    setPassword("");
  }

  async function onCode(event: FormEvent) {
    event.preventDefault();
    if (step.kind !== "code") return;
    setError(null);
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6 digit code.");
      return;
    }
    setPending(true);
    const result = await adminAuth.verify(step.token, code);
    setPending(false);
    if (!result.ok) {
      /* @info - An expired or spent code cannot be retried: start again from the password. */
      if (/expired/i.test(result.message)) setStep({ kind: "password" });
      setCode("");
      return setError(result.message);
    }
    router.replace("/admin/blog");
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[420px] flex-col justify-center px-6 py-12">
      <form
        onSubmit={step.kind === "password" ? onPassword : onCode}
        noValidate
        className="flex flex-col gap-6"
      >
        <header className="flex flex-col gap-2">
          <p className="text-[13px] text-ink/55">Reportlee operators</p>
          <h1 className="text-[30px] text-ink leading-[1.1] tracking-[-0.02em]">
            {step.kind === "password" ? "Operator sign in" : "Enter your code"}
          </h1>
          <p className="text-[14.5px] text-muted-foreground">
            {step.kind === "password"
              ? "This area is for Reportlee staff."
              : "If this account can sign in here, a 6 digit code was sent to its email."}
          </p>
        </header>

        {ended && step.kind === "password" ? (
          <output className="block rounded-xl bg-[#f6f7f9] px-4 py-3 text-[14px] text-ink dark:bg-[#2a2b30]">
            You were signed out.
          </output>
        ) : null}
        {error ? <FormAlert message={error} /> : null}

        {step.kind === "password" ? (
          <>
            <AuthField
              label="Email address"
              name="email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <AuthField
              label="Password"
              name="password"
              reveal
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <AuthSubmit
              label="Continue"
              pendingLabel="Checking"
              pending={pending}
            />
          </>
        ) : (
          <>
            <AuthField
              label="6 digit code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, ""))
              }
            />
            <AuthSubmit
              label="Sign in"
              pendingLabel="Signing in"
              pending={pending}
            />
            <button
              type="button"
              onClick={() => {
                setStep({ kind: "password" });
                setError(null);
                setCode("");
              }}
              className="text-left text-[14px] text-ink/70 underline underline-offset-4"
            >
              Start again
            </button>
          </>
        )}
      </form>
    </main>
  );
}
