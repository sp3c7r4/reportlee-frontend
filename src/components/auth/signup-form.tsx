"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import { AuthField } from "@/components/auth/auth-field";
import { AuthSubmit } from "@/components/auth/auth-submit";
import { FormAlert } from "@/components/auth/form-alert";
import { signUp } from "@/lib/auth";
import { hasPendingInvite, invitedEmail } from "@/lib/invitations";
import { writeFlow } from "@/lib/session";
import { browserStorage } from "@/lib/tokens";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

type FieldErrors = {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
};

export function SignupForm() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  /* @info - The framework keeps a page you navigated away from mounted but hidden. Without this the
     typed password stays in a hidden input for the rest of the session. */
  useEffect(() => () => setPassword(""), []);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [invited, setInvited] = useState(false);

  /* @info - Read after mount: sessionStorage does not exist while the server renders. */
  useEffect(() => {
    setInvited(hasPendingInvite(browserStorage()));
    setEmail((current) => current || invitedEmail(browserStorage()));
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextErrors: FieldErrors = {};
    if (!firstName.trim()) nextErrors.firstName = "Enter your first name.";
    if (!lastName.trim()) nextErrors.lastName = "Enter your last name.";
    if (!EMAIL_PATTERN.test(email.trim()))
      nextErrors.email = "Enter a valid email address.";
    if (password.length < MIN_PASSWORD) {
      nextErrors.password = `Use at least ${MIN_PASSWORD} characters.`;
    }
    setErrors(nextErrors);
    setFormError(null);
    if (
      nextErrors.firstName ||
      nextErrors.lastName ||
      nextErrors.email ||
      nextErrors.password
    ) {
      return;
    }

    setPending(true);
    const result = await signUp({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password,
    });
    setPending(false);

    if (result.ok) {
      // Confirm the address on the screen built for it, with the code screen
      // carrying the flow that asked for the code.
      writeFlow({
        flow: "signup",
        email: email.trim(),
        requestedAt: result.requestedAt ?? Date.now(),
        token: result.token,
      });
      router.replace(
        `/verify?flow=signup&email=${encodeURIComponent(email.trim())}`,
      );
      return;
    }
    setFormError(result.message);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-7">
      <header className="flex flex-col gap-2">
        <h1 className="text-[34px] text-ink leading-[1.1] tracking-[-0.02em]">
          Create your account
        </h1>
        <p className="text-[15px] text-muted-foreground">
          Set up a workspace for your team in a minute.
        </p>
      </header>

      {invited ? (
        <p className="rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13.5px] text-ink/80 leading-[1.55] dark:bg-[#2a2b30]">
          You are signing up from an invitation. We filled in the address it was
          sent to. Use that one, and you will join the Workspace straight after
          you verify it.
        </p>
      ) : null}
      {formError ? <FormAlert message={formError} /> : null}

      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-2 gap-3">
          <AuthField
            label="First name"
            name="firstName"
            autoComplete="given-name"
            placeholder="Amaka"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            error={errors.firstName}
          />
          <AuthField
            label="Last name"
            name="lastName"
            autoComplete="family-name"
            placeholder="Obi"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            error={errors.lastName}
          />
        </div>
        <AuthField
          label="Work email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@company.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          error={errors.email}
        />
        <AuthField
          label="Password"
          name="password"
          reveal
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          error={errors.password}
        />
      </div>

      <p className="text-[12.5px] text-muted-foreground leading-[1.6]">
        By creating an account you agree to the{" "}
        <Link href="/terms" className="underline underline-offset-4">
          Terms of Service
        </Link>{" "}
        and the{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          Privacy Policy
        </Link>
        .
      </p>

      <AuthSubmit
        label="Create account"
        pendingLabel="Creating account"
        pending={pending}
      />

      <p className="text-[14.5px] text-muted-foreground">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
