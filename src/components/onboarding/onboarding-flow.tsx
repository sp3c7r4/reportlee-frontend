"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AuthSubmit } from "@/components/auth/auth-submit";
import { FieldError, FormAlert } from "@/components/auth/form-alert";
import {
  type InviteRow,
  InviteStep,
} from "@/components/onboarding/invite-step";
import { SpaceStep } from "@/components/onboarding/space-step";
import { StepIndicator } from "@/components/onboarding/step-indicator";
import { WorkspaceStep } from "@/components/onboarding/workspace-step";
import { gsap, MOTION_OK, useGSAP } from "@/lib/gsap";
import { me } from "@/lib/me";
import { members } from "@/lib/members";
import {
  cleanRows,
  invalidInviteIndexes,
  isReservedSlug,
  nextStep,
  type OnboardingStepId,
  previousStep,
  STEPS,
  slugify,
  stepFromParam,
} from "@/lib/onboarding";
import { workspaces } from "@/lib/workspaces";

type OnboardingFlowProps = {
  /** From the address, already the only thing the URL is allowed to carry. */
  initialStep?: string;
};

/* @info - The address check is a hint, not a rule (D5): the create call decides, and the
 * server can still refuse a slug this answered as free. */
const SLUG_REASON: Record<"invalid" | "reserved" | "taken", string> = {
  invalid: "That address is not valid.",
  reserved: "That address is reserved.",
  taken: "That address is taken.",
};

/**
 * The first-run flow: three steps, one route, the step in the address.
 *
 * Values stay in this component for the length of the visit. Nothing is stored
 * and nothing is sent, which is why no step claims anything was created, and why
 * the only thing worth surviving a reload is the step itself.
 *
 * The step change is the one authored moment on this surface: the incoming step
 * rises, its heading and fields follow in sequence, and the progress line grows to
 * the new position. All of it inside the reduced motion query, so a user who asked
 * for stillness gets the state change and nothing else.
 */
export function OnboardingFlow({ initialStep }: OnboardingFlowProps) {
  const router = useRouter();
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  /* @info - Read once, from the value the page loaded with. A later navigation back to the
   * first step must not be undone by the membership check below, which is why this is state
   * and not the live prop. */
  const [requestedStep] = useState<OnboardingStepId>(
    () => stepFromParam(initialStep).id,
  );
  const [stepId, setStepId] = useState<OnboardingStepId>(requestedStep);
  const step = stepFromParam(stepId);

  const [orgName, setOrgName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [spaces, setSpaces] = useState<string[]>([""]);
  const [invites, setInvites] = useState<InviteRow[]>([
    { email: "", role: "staff" },
  ]);
  const [orgError, setOrgError] = useState<string | undefined>();
  const [slugError, setSlugError] = useState<string | undefined>();
  const [invalidInvites, setInvalidInvites] = useState<number[]>([]);

  /* @info - The Workspace the rest of the flow writes into. Set by step 1 or read from an
   * Admin membership on mount (D3, D9). */
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const arrived = useRef(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | undefined>();
  const [slugHint, setSlugHint] = useState<string | undefined>();
  const [spaceErrors, setSpaceErrors] = useState<Record<string, string>>({});
  const [inviteErrors, setInviteErrors] = useState<Record<string, string>>({});

  /* @info - The server refuses a Staff or Head invitation with no Space ("Choose a Space for
   * this role"). The first-run flow has no Space picker, so an invitation that needs a Space
   * goes into the first one this Workspace has. Ids only: the team step never shows them. */
  const [spaceIds, setSpaceIds] = useState<string[]>([]);

  // The heading of a new step takes focus, so the flow is walkable by keyboard
  // without hunting for where the content moved to.
  useEffect(() => {
    heading.current?.focus();
  }, []);

  /* @info - D3: setup belongs to a Workspace the person administers. `lastWorkspaceId`
   * names the one they were last in, and only an Admin membership there opens the flow on
   * Spaces. A person invited to someone else's Workspace as Staff or Head goes straight to
   * the dashboard (invite-signup-joins-workspace D4). */
  useEffect(() => {
    let live = true;
    void me.fetchMemberships().then((result) => {
      if (!live || !result.ok) return;
      const { memberships, lastWorkspaceId } = result.data;
      const held = memberships.find((m) => m.workspaceId === lastWorkspaceId);
      if (!held || held.role !== "admin") {
        /* @info - Anyone who already belongs somewhere (an invitee as Staff or Head, say)
         * must never be offered to create a Workspace by accident. */
        /* Only on arrival: later step changes re-run this effect after this very flow
         * created the Workspace, and must not bounce the person out mid-setup. */
        if (!arrived.current && memberships.length > 0)
          router.replace("/dashboard");
        arrived.current = true;
        return;
      }
      arrived.current = true;
      setWorkspaceId(held.workspaceId);
      void members.listSpaces(held.workspaceId).then((spaces) => {
        if (live && spaces.ok)
          setSpaceIds(spaces.data.map((space) => space.id));
      });
      if (requestedStep === "workspace") {
        setStepId("spaces");
        router.replace("/onboarding?step=spaces", { scroll: false });
      }
    });
    return () => {
      live = false;
    };
  }, [requestedStep, router]);

  /* @info - Advisory only: the create call is what decides. An address too short to exist
   * or one the product reserves is answered on the field already, so the server is not asked. */
  useEffect(() => {
    const address = slug.trim();
    if (address.length < 3 || isReservedSlug(address)) {
      setSlugHint(undefined);
      return;
    }
    let live = true;
    const timer = setTimeout(() => {
      void workspaces.slugAvailable(address).then((result) => {
        if (!live) return;
        setSlugHint(
          result.ok
            ? result.data.available
              ? "That address is free."
              : SLUG_REASON[result.data.reason ?? "taken"]
            : undefined,
        );
      });
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [slug]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const fields = gsap.utils.toArray<HTMLElement>("[data-step-field]");
        const line = root.current?.querySelector<HTMLElement>(
          "[data-progress-line]",
        );
        const timeline = gsap.timeline();

        timeline.fromTo(
          panel.current,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" },
        );
        if (fields.length > 0) {
          timeline.fromTo(
            fields,
            { opacity: 0, y: 12 },
            {
              opacity: 1,
              y: 0,
              duration: 0.45,
              stagger: 0.045,
              ease: "power3.out",
            },
            "-=0.38",
          );
        }
        if (line) {
          timeline.fromTo(
            line,
            { scaleX: Math.max(0.18, step.index / STEPS.length) },
            {
              scaleX: (step.index + 1) / STEPS.length,
              duration: 0.5,
              ease: "power3.out",
            },
            0,
          );
        }

        return () => {
          timeline.kill();
        };
      });
      return () => mm.revert();
    },
    { dependencies: [step.id], scope: root, revertOnUpdate: true },
  );

  function goTo(id: OnboardingStepId) {
    setStepId(id);
    router.replace(`/onboarding?step=${id}`, { scroll: false });
  }

  function advance() {
    const next = nextStep(step);
    if (!next) {
      router.replace("/dashboard");
      return;
    }
    goTo(next.id);
  }

  /* @info - One step, one write. Step 1 creates the Workspace, which is what makes a later
   * failure resumable: the membership exists, so the dashboard gate lets the person in. */
  async function handleSubmit() {
    if (pending) return;
    setFormError(undefined);
    if (step.id === "workspace") return createWorkspace();
    if (step.id === "spaces") return createSpaces();
    return sendInvitations();
  }

  async function createWorkspace() {
    const name = orgName.trim();
    const address = slugify(slug);
    setOrgError(name ? undefined : "Give your workspace a name to continue.");
    setSlugError(
      !address
        ? "Add a letter or a number so the address is not empty."
        : isReservedSlug(address)
          ? "That address is reserved. Choose another name."
          : undefined,
    );
    if (!name || !address || isReservedSlug(address)) return;

    setSlug(address);
    setPending(true);
    const result = await workspaces.create(name, address);
    setPending(false);

    if (!result.ok) {
      const nameProblem = result.fieldErrors?.name;
      const slugProblem = result.fieldErrors?.slug;
      setOrgError(nameProblem);
      setSlugError(slugProblem);
      if (!nameProblem && !slugProblem) setFormError(result.message);
      return;
    }

    setWorkspaceId(result.data.workspace.id);
    goTo("spaces");
  }

  async function createSpaces() {
    if (!workspaceId) {
      setFormError("Reload the page and try again.");
      return;
    }

    const named = cleanRows(spaces);
    if (named.length === 0) {
      advance();
      return;
    }

    setPending(true);
    setSpaceErrors({});
    let created = 0;
    const createdIds: string[] = [];
    let failure: { name: string; message: string } | null = null;
    for (const [index, name] of named.entries()) {
      const result = await members.createSpace(workspaceId, name);
      if (!result.ok) {
        failure = { name, message: result.fieldErrors?.name ?? result.message };
        break;
      }
      createdIds.push(result.data.id);
      created = index + 1;
    }
    setPending(false);

    if (createdIds.length > 0) setSpaceIds((ids) => [...ids, ...createdIds]);

    if (failure) {
      setSpaceErrors({ [failure.name]: failure.message });
      const done = new Set(named.slice(0, created));
      setSpaces((rows) => rows.filter((row) => !done.has(row.trim())));
      return;
    }

    setSpaces([""]);
    advance();
  }

  async function sendInvitations() {
    if (!workspaceId) {
      setFormError("Reload the page and try again.");
      return;
    }

    const rejected = invalidInviteIndexes(invites);
    setInvalidInvites(rejected);
    if (rejected.length > 0) return;

    const filled = invites
      .map((row) => ({
        email: row.email.trim(),
        role: row.role,
        spaceId: row.role === "admin" ? null : (spaceIds[0] ?? null),
      }))
      .filter((row) => row.email.length > 0);
    if (filled.length === 0) {
      advance();
      return;
    }
    if (filled.some((row) => row.role !== "admin" && row.spaceId === null)) {
      setFormError(
        "Staff join a Space, so add one in the Spaces step first, or invite an Admin.",
      );
      return;
    }

    setPending(true);
    setInviteErrors({});
    let sent = 0;
    let failure: { email: string; message: string } | null = null;
    for (const row of filled) {
      const result = await members.inviteMembers(workspaceId, [row]);
      if (!result.ok) {
        failure = {
          email: row.email,
          message: result.fieldErrors?.email ?? result.message,
        };
        break;
      }
      sent += 1;
    }
    setPending(false);

    if (failure) {
      setInviteErrors({ [failure.email.toLowerCase()]: failure.message });
      const done = new Set(
        filled.slice(0, sent).map((row) => row.email.toLowerCase()),
      );
      setInvites((rows) =>
        rows.filter((row) => !done.has(row.email.trim().toLowerCase())),
      );
      return;
    }

    setInvites([{ email: "", role: "staff" }]);
    advance();
  }

  const previous = previousStep(step);

  return (
    <div ref={root} className="flex flex-col gap-8">
      <StepIndicator current={step} />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleSubmit();
        }}
        noValidate
        className="flex flex-col gap-8"
      >
        <div ref={panel} className="flex flex-col gap-6">
          <div data-step-field className="flex flex-col gap-2">
            <h1
              ref={heading}
              tabIndex={-1}
              className="text-[34px] text-ink leading-[1.1] tracking-[-0.02em] focus-visible:outline-none"
            >
              {step.heading}
            </h1>
            <p className="text-[15px] text-muted-foreground leading-[1.6]">
              {step.supporting}
            </p>
          </div>

          {step.id === "workspace" ? (
            <div data-step-field className="flex flex-col gap-6">
              <WorkspaceStep
                orgName={orgName}
                slug={slug}
                slugTouched={slugTouched}
                error={orgError}
                hint={slugHint}
                onOrgName={(value) => {
                  setOrgName(value);
                  setFormError(undefined);
                  setOrgError(undefined);
                  if (!slugTouched) {
                    const derived = slugify(value);
                    setSlug(derived);
                    if (derived && !isReservedSlug(derived))
                      setSlugError(undefined);
                  }
                }}
                onSlug={(value) => {
                  const next = slugify(value);
                  setSlug(next);
                  setSlugTouched(true);
                  if (!isReservedSlug(next)) setSlugError(undefined);
                }}
              />
              {slugError ? (
                <div className="-mt-3">
                  <FieldError message={slugError} />
                </div>
              ) : null}
            </div>
          ) : null}

          {step.id === "spaces" ? (
            <div data-step-field className="flex flex-col gap-6">
              <SpaceStep
                rows={spaces}
                errors={spaceErrors}
                onRow={(index, value) => {
                  setSpaceErrors({});
                  setSpaces((rows) =>
                    rows.map((row, i) => (i === index ? value : row)),
                  );
                }}
                onAdd={() => setSpaces((rows) => [...rows, ""])}
                onRemove={(index) =>
                  setSpaces((rows) => rows.filter((_, i) => i !== index))
                }
              />
            </div>
          ) : null}

          {step.id === "team" ? (
            <div data-step-field className="flex flex-col gap-6">
              <InviteStep
                rows={invites}
                invalid={invalidInvites}
                errors={inviteErrors}
                onRow={(index, patch) => {
                  setInviteErrors({});
                  setInvites((rows) =>
                    rows.map((row, i) =>
                      i === index ? { ...row, ...patch } : row,
                    ),
                  );
                }}
                onAdd={() =>
                  setInvites((rows) => [...rows, { email: "", role: "staff" }])
                }
                onRemove={(index) =>
                  setInvites((rows) => rows.filter((_, i) => i !== index))
                }
              />
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-3">
          {formError ? <FormAlert message={formError} /> : null}

          <AuthSubmit
            label={step.continueLabel}
            pendingLabel="Working"
            pending={pending}
          />

          <div className="flex items-center justify-between gap-4">
            {previous ? (
              <button
                type="button"
                onClick={() => goTo(previous.id)}
                className="font-medium text-[13.5px] text-muted-foreground transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/50"
              >
                Back
              </button>
            ) : (
              <span />
            )}

            {step.skippable ? (
              <button
                type="button"
                onClick={advance}
                className="font-medium text-[13.5px] text-muted-foreground transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink/50"
              >
                Skip for now
              </button>
            ) : null}
          </div>
        </div>
      </form>

      {/* The animation is not the only signal that the step changed. */}
      <output aria-live="polite" className="sr-only">
        Step {step.index + 1} of {STEPS.length}: {step.heading}
      </output>
    </div>
  );
}
