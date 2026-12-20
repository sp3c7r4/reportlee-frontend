"use client";

import { type FormEvent, useCallback, useEffect, useState } from "react";
import { useOperator } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import type { Operator } from "@/lib/admin/auth";
import { operatorsApi } from "@/lib/admin/operators";

export function OperatorsScreen() {
  const me = useOperator();
  const [list, setList] = useState<Operator[] | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; bad: boolean } | null>(
    null,
  );
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  const load = useCallback(async () => {
    setFailure(null);
    const result = await operatorsApi.list();
    if (result.ok) setList(result.data);
    else setFailure(result.message);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function grant(event: FormEvent) {
    event.preventDefault();
    setNotice(null);
    if (!email.trim())
      return setNotice({
        text: "Enter the email of an existing account.",
        bad: true,
      });
    setBusy(true);
    const result = await operatorsApi.grant(email.trim());
    setBusy(false);
    if (!result.ok) return setNotice({ text: result.message, bad: true });
    setEmail("");
    setNotice({ text: `${result.data.name} is now an operator.`, bad: false });
    void load();
  }

  async function revoke(id: string) {
    setNotice(null);
    setBusy(true);
    const result = await operatorsApi.revoke(id);
    setBusy(false);
    setConfirming(null);
    if (!result.ok) return setNotice({ text: result.message, bad: true });
    void load();
  }

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <header>
        <h1 className="text-[26px] tracking-[-0.02em]">Operators</h1>
        <p className="text-[14px] text-ink/60">
          People who can sign in to this console. Add someone who already has a
          Reportlee account.
        </p>
      </header>

      <form onSubmit={grant} className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-60 flex-1 flex-col gap-1 text-[13px]">
          Email of an existing account
          <input
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            className="h-10 rounded-xl border border-hairline px-3 text-[14px]"
          />
        </label>
        <Button type="submit" disabled={busy}>
          Add operator
        </Button>
      </form>

      {notice?.bad ? (
        <p
          role="alert"
          className="rounded-xl bg-[#fde8e8] px-4 py-3 text-[13.5px] dark:bg-[#3d2224]"
        >
          {notice.text}
        </p>
      ) : notice ? (
        <output className="block rounded-xl bg-surface-muted px-4 py-3 text-[13.5px]">
          {notice.text}
        </output>
      ) : null}

      {failure ? (
        <div role="alert" className="flex items-center gap-3 text-[14px]">
          {failure}
          <Button variant="outline" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : list === null ? (
        <p className="text-[14px] text-ink/55">Loading operators</p>
      ) : list.length === 0 ? (
        <p className="text-[14px] text-ink/55">No operators yet.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {list.map((operator) => (
            <li
              key={operator.id}
              className="flex items-center gap-3 rounded-xl bg-surface-muted px-4 py-3"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14.5px]">
                  {operator.name}
                  {operator.id === me?.id ? " (you)" : ""}
                </span>
                <span className="block truncate text-[12.5px] text-ink/55">
                  {operator.email}
                </span>
              </span>
              {confirming === operator.id ? (
                <span className="flex gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() => void revoke(operator.id)}
                  >
                    Remove
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setConfirming(null)}
                  >
                    Cancel
                  </Button>
                </span>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirming(operator.id)}
                >
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
