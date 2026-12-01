"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useShell } from "@/components/dashboard/shell-context";

/**
 * @info - "My Space" is the Head's way into the Space page they already have at
 * `/dashboard/spaces/:id`. The id comes from their Membership, never from the address, so the
 * link cannot be pointed at somebody else's Space. A person with no Space is told so.
 */
export function MySpace() {
  const { membership } = useShell();
  const router = useRouter();
  const spaceId = membership.spaceId;

  useEffect(() => {
    if (spaceId) router.replace(`/dashboard/spaces/${spaceId}`);
  }, [router, spaceId]);

  if (spaceId) {
    return (
      <div className="w-full px-4 py-6 sm:px-6">
        <p className="text-[13px] text-ink/60">Opening your Space.</p>
      </div>
    );
  }

  return (
    <div className="w-full px-4 py-6 sm:px-6">
      <h1 className="font-bold text-[24px] text-ink tracking-[-0.03em]">
        My Space
      </h1>
      <p className="mt-2 max-w-[60ch] text-[13px] text-ink/60 leading-[1.6]">
        You are not in a Space yet. A Workspace Admin can add you to one.
      </p>
    </div>
  );
}
