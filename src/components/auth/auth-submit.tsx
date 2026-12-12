"use client";

import { Loading03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Button } from "@/components/ui/button";

type AuthSubmitProps = {
  label: string;
  pendingLabel: string;
  pending: boolean;
};

export function AuthSubmit({ label, pendingLabel, pending }: AuthSubmitProps) {
  return (
    <Button
      type="submit"
      disabled={pending}
      className="h-12 w-full rounded-xl bg-[#111114] text-white hover:bg-black dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5] font-medium text-[15px] transition-colors"
    >
      {pending ? (
        <>
          <HugeiconsIcon
            icon={Loading03Icon}
            strokeWidth={2.2}
            className="size-[18px] animate-spin"
          />
          {pendingLabel}
        </>
      ) : (
        label
      )}
    </Button>
  );
}
