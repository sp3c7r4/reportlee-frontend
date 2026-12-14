"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { AuthSubmit } from "@/components/auth/auth-submit";
import { FormAlert } from "@/components/auth/form-alert";
import { signIn } from "@/lib/auth";
import { destinationAfterSession, invitedEmail } from "@/lib/invitations";
import { browserStorage } from "@/lib/tokens";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

type FieldErrors = { email?: string; password?: string };

/**
 * Sign in with a password, with the other way in offered beneath it.
 *
 * The code route is its own screen rather than a tab here: it asks for less, so
 * it deserves its own heading and its own step, and the user who does not want it
 * never sees it. The button is a link, because that is what it does.
 */
export function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const router = useRouter();

  /* @info - From an invitation link: start with the invited address. It stays editable. */
  useEffect(() => {
    setEmail((current) => current || invitedEmail(browserStorage()));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FieldErrors = {};
    if (!EMAIL_PATTERN.test(email.trim()))
      nextErrors.email = "Enter a valid email address.";
    if (password.length < MIN_PASSWORD) {
      nextErrors.password = `Passwords are at least ${MIN_PASSWORD} characters.`;
    }
    setErrors(nextErrors);
    setFormError(null);
    if (nextErrors.email || nextErrors.password) return;

    setPending(true);
    const result = await signIn(email.trim(), password);
    setPending(false);

    if (result.ok) {
      // signIn stored the token pair; the frame reads that, not a record of an email.
      router.replace(destinationAfterSession(browserStorage(), "/dashboard"));
      return;
    }
    setFormError(result.message);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-7">
      <header className="flex flex-col gap-2">
        <h1 className="text-[34px] text-ink leading-[1.1] tracking-[-0.02em]">
          Sign in
        </h1>
        <p className="text-[15px] text-muted-foreground">
          Welcome back. Enter your details to continue.
        </p>
      </header>

      {formError ? <FormAlert message={formError} /> : null}

      <div className="flex flex-col gap-5">
        <AuthField
          label="Email address"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <AuthField
          label="Password"
          name="password"
          reveal
          autoComplete="current-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
          action={
            <Link
              href="/forgot-password"
              className="font-medium text-ink/70 transition-colors hover:text-ink"
            >
              Forgot password?
            </Link>
          }
        />
      </div>

      <AuthSubmit label="Sign in" pendingLabel="Signing in" pending={pending} />

      <Link
        href="/login/otp"
        className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#f6f7f9] font-medium text-[15px] text-ink transition-colors hover:bg-[#eef0f3] dark:bg-[#2a2b30] dark:hover:bg-[#303137] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/50"
      >
        Login with OTP
      </Link>

      <p className="text-[14.5px] text-muted-foreground">
        Don't have an account?{" "}
        <Link
          href="/signup"
          className="font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
        >
          Sign up
        </Link>
      </p>
    </form>
  );
}
