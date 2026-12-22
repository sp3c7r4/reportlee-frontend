"use client";

import { useEffect, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { members } from "@/lib/members";

export const CARD = "rounded-3xl bg-white p-6 dark:bg-[#212226] sm:p-8";
export const FIELD =
  "h-10 w-full rounded-xl border border-black/10 bg-transparent px-3 text-sm dark:border-white/15";

export function Problem({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-2xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-500/15 dark:text-red-200"
    >
      {message}
    </p>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="text-sm text-muted-foreground">{text}</p>;
}

/**
 * An Admin has no Space, so a write must name one. Staff and Heads use their own, so this
 * renders nothing for them and `spaceId` stays undefined (the server uses their Space).
 */
export function useSpaceChoice() {
  const { membership, workspace } = useShell();
  const [spaces, setSpaces] = useState<{ id: string; name: string }[]>([]);
  const [spaceId, setSpaceId] = useState("");
  const isAdmin = membership.role === "admin";
  useEffect(() => {
    if (!isAdmin) return;
    void members.listSpaces(workspace.id).then((r) => {
      if (!r.ok) return;
      const open = r.data.filter((s) => !s.archived);
      setSpaces(open);
      setSpaceId((cur) => cur || open[0]?.id || "");
    });
  }, [isAdmin, workspace.id]);
  const picker = isAdmin ? (
    <div className="flex items-center gap-2">
      <label htmlFor="space-choice" className="text-sm">
        Space
      </label>
      <select
        id="space-choice"
        className={`${FIELD} w-auto`}
        value={spaceId}
        onChange={(e) => setSpaceId(e.target.value)}
      >
        {spaces.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </div>
  ) : null;
  return { picker, spaceId: isAdmin ? spaceId : undefined };
}
