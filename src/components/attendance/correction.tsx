"use client";

import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  type AttendanceRecord,
  type AttendanceRow,
  attendanceApi,
  correctionBody,
  timeLabel,
  toLocalInput,
} from "@/lib/attendance";

const FIELD =
  "mt-1 h-10 w-full rounded-xl border border-black/10 bg-transparent px-3 text-sm dark:border-white/15";

/** The latest correction, in words. Nothing for a record nobody touched. */
export function CorrectedNote({
  record,
  zone,
}: {
  record: AttendanceRecord;
  zone: string;
}) {
  const last = record.corrections?.at(-1);
  if (!last) return null;
  const { checkInAt, checkOutAt } = last.before;
  return (
    <span className="mt-1 block max-w-64 text-xs text-muted-foreground">
      Corrected by {last.byName}: {last.reason}. Was{" "}
      {timeLabel(checkInAt, zone)} to{" "}
      {checkOutAt ? timeLabel(checkOutAt, zone) : "still open"}.
    </span>
  );
}

export function CorrectDialog({
  workspaceId,
  record,
  zone,
  onClose,
  onSaved,
}: {
  workspaceId: string;
  record: AttendanceRow;
  zone: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [checkIn, setCheckIn] = useState(() =>
    toLocalInput(record.checkInAt, zone),
  );
  const [checkOut, setCheckOut] = useState(() =>
    record.checkOutAt ? toLocalInput(record.checkOutAt, zone) : "",
  );
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const body = correctionBody(record, { checkIn, checkOut }, zone, reason);
    if (!body) return setProblem("Change the check in or the check out time.");
    setSaving(true);
    setProblem(null);
    setFields({});
    const done = await attendanceApi.correct(workspaceId, record.id, body);
    setSaving(false);
    if (done.ok) return onSaved();
    if (done.fieldErrors) setFields(done.fieldErrors);
    else setProblem(done.message);
  };

  const why = (name: string) =>
    fields[name] && (
      <span role="alert" className="mt-1 block text-red-700 dark:text-red-300">
        {fields[name]}
      </span>
    );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Correct {record.personName}'s times</DialogTitle>
          <DialogDescription>
            The old times are kept, with your name and reason.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void save(e)} className="flex flex-col gap-3">
          <label className="text-sm">
            Check in
            <input
              type="datetime-local"
              required
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className={FIELD}
            />
            {why("checkInAt")}
          </label>
          <label className="text-sm">
            Check out
            <input
              type="datetime-local"
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className={FIELD}
            />
            {why("checkOutAt")}
          </label>
          <label className="text-sm">
            Reason
            <textarea
              required
              minLength={5}
              maxLength={500}
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={`${FIELD} h-auto py-2`}
            />
            {why("reason")}
          </label>
          {problem && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {problem}
            </p>
          )}
          <Button type="submit" disabled={saving}>
            {saving ? "Saving" : "Save correction"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
