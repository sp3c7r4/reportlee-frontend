import { Alert02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

/* @info - One solid red (#d42a2f) for every error in auth and onboarding: a small solid tile with a white icon, then the words. */
function ErrorTile() {
  return (
    <span
      aria-hidden="true"
      className="mt-px grid size-5 shrink-0 place-items-center rounded-md bg-[#d42a2f] text-white"
    >
      <HugeiconsIcon icon={Alert02Icon} strokeWidth={2.4} className="size-3" />
    </span>
  );
}

/** A message under one field, tied to it by `id` for aria-describedby. */
export function FieldError({ id, message }: { id?: string; message: string }) {
  return (
    <p
      id={id}
      role="alert"
      className="flex items-start gap-2 font-normal text-[13px] text-[#d42a2f] leading-[1.45]"
    >
      <ErrorTile />
      {message}
    </p>
  );
}

/** Form-level failure: what went wrong, and what to do about it. */
export function FormAlert({ message }: { message: string }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-3 rounded-xl bg-[#fde8e8] px-4 py-3 text-[14px] text-[#111114] leading-[1.5] dark:bg-[#3d2224] dark:text-white"
    >
      <ErrorTile />
      {message}
    </p>
  );
}
