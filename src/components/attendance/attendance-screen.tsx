"use client";

import { useCallback, useEffect, useState } from "react";
import { DataPage } from "@/components/dashboard/page-wrappers";
import { useShell } from "@/components/dashboard/shell-context";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { putWithProgress } from "@/lib/attachment-upload";
import {
  type AttendanceRecord,
  type AttendanceRow,
  attendanceApi,
  canRecord,
  canReview,
  dayLabel,
  durationLabel,
  flagLabel,
  mapUrl,
  type Place,
  photoProblem,
  timeLabel,
  today,
  toPlace,
} from "@/lib/attendance";
import { CameraCapture } from "./camera-capture";
import { CorrectDialog, CorrectedNote } from "./correction";

/* @info - One screen for the three roles: Staff and Heads get the check-in card and their own
   day, Heads and Admins also get the review table. The server decides who may see what; the
   role only decides what is offered. */

type Step =
  | { kind: "idle" }
  | { kind: "locating" }
  | { kind: "uploading"; percent: number }
  | { kind: "no-location" }
  | { kind: "camera"; place: Place }
  | { kind: "error"; message: string };

const CARD = "rounded-3xl bg-white p-6 dark:bg-[#212226] sm:p-8";

function askPlace(): Promise<Place | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve(
          toPlace({
            latitude: p.coords.latitude,
            longitude: p.coords.longitude,
            accuracy: p.coords.accuracy,
          }),
        ),
      () => resolve(null),
      { timeout: 10_000, enableHighAccuracy: true },
    );
  });
}

function FlagChips({ flags }: { flags: string[] }) {
  if (flags.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {flags.map((flag) => (
        <span
          key={flag}
          className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-900 dark:bg-amber-500/20 dark:text-amber-200"
        >
          {flagLabel(flag)}
        </span>
      ))}
    </span>
  );
}

export function AttendanceScreen() {
  const { membership, workspace } = useShell();
  const zone = workspace.timeZone;
  const role = membership.role;
  const [day, setDay] = useState(() => today(new Date(), zone));
  const [mine, setMine] = useState<AttendanceRecord[] | null>(null);
  /* @info - A shift can run past midnight, so "am I checked in" is asked over the last 3 days, whatever day is shown. */
  const [openShift, setOpenShift] = useState<AttendanceRecord | null>(null);
  const [rows, setRows] = useState<AttendanceRow[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [fixing, setFixing] = useState<AttendanceRow | null>(null);
  const [step, setStep] = useState<Step>({ kind: "idle" });
  const [photo, setPhoto] = useState<{ url: string; label: string } | null>(
    null,
  );

  const load = useCallback(async () => {
    setProblem(null);
    /* @info - Staff have no picker, so a screen left open past midnight moves to the new day. */
    const shown = canReview(role) ? day : today(new Date(), zone);
    const jobs: Promise<void>[] = [];
    if (canRecord(role)) {
      const now = today(new Date(), zone);
      const from = today(new Date(Date.now() - 3 * 86_400_000), zone);
      jobs.push(
        attendanceApi.mine(workspace.id, from, now).then((r) => {
          if (r.ok) setOpenShift(r.data.items.find((x) => x.open) ?? null);
          else setProblem(r.message);
        }),
      );
      jobs.push(
        attendanceApi.mine(workspace.id, shown, shown).then((r) => {
          if (r.ok) setMine(r.data.items);
          else setProblem(r.message);
        }),
      );
    }
    if (canReview(role)) {
      jobs.push(
        attendanceApi.review(workspace.id, shown, shown).then((r) => {
          if (r.ok) setRows(r.data.items);
          else setProblem(r.message);
        }),
      );
    }
    await Promise.all(jobs);
  }, [role, workspace.id, day, zone]);

  useEffect(() => {
    void load();
  }, [load]);

  const open = openShift;

  const send = async (file: File, place: Place) => {
    setStep({ kind: "uploading", percent: 0 });
    const signed = await attendanceApi.presign(workspace.id, file);
    if (!signed.ok) return setStep({ kind: "error", message: signed.message });
    const put = await putWithProgress(signed.data.uploadUrl, file, (percent) =>
      setStep({ kind: "uploading", percent }),
    );
    if (!put.ok) return setStep({ kind: "error", message: put.message });
    const act = open ? attendanceApi.checkOut : attendanceApi.checkIn;
    const done = await act(workspace.id, signed.data.key, place);
    if (!done.ok) return setStep({ kind: "error", message: done.message });
    setStep({ kind: "idle" });
    await load();
  };

  /* @info - Location first: the person is asked for it the moment they begin, and without it nothing else opens. */
  const begin = async () => {
    setStep({ kind: "locating" });
    const place = await askPlace();
    if (!place) return setStep({ kind: "no-location" });
    setStep({ kind: "camera", place });
  };

  const onShot = async (file: File, place: Place) => {
    const bad = photoProblem(file);
    if (bad) return setStep({ kind: "error", message: bad });
    await send(file, place);
  };

  const showPhoto = async (id: string, side: "in" | "out", label: string) => {
    const r = await attendanceApi.photo(workspace.id, id, side);
    if (r.ok) setPhoto({ url: r.data.url, label });
    else setProblem(r.message);
  };

  const busy =
    step.kind === "locating" ||
    step.kind === "uploading" ||
    step.kind === "camera";

  return (
    <DataPage className="flex flex-col gap-6">
      <div className={CARD}>
        <h1 className="text-2xl font-light">Attendance</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {canRecord(role)
            ? "Check in and out with a photo and your location. The time is set by the server."
            : "See who is on site, with photo and place."}
        </p>
        {canReview(role) ? (
          <div className="mt-4 flex items-center gap-3">
            <label htmlFor="attendance-day" className="text-sm">
              Day
            </label>
            <input
              id="attendance-day"
              type="date"
              value={day}
              max={today(new Date(), zone)}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className="h-10 rounded-xl border border-black/10 bg-transparent px-3 text-sm dark:border-white/15"
            />
          </div>
        ) : (
          /* @info - Staff only ever see today, so the date is text, not a field. */
          <p className="mt-4 text-sm">
            Today, {dayLabel(today(new Date(), zone))}
          </p>
        )}
      </div>

      {problem && (
        <p
          role="alert"
          className="rounded-2xl bg-red-50 p-4 text-sm text-red-800 dark:bg-red-500/15 dark:text-red-200"
        >
          {problem}
        </p>
      )}

      {canRecord(role) && (
        <div className={CARD}>
          <h2 className="text-lg font-light">
            {open
              ? `Checked in at ${timeLabel(open.checkInAt, zone)}`
              : "Not checked in"}
          </h2>
          {open && (
            <p className="mt-1 text-sm text-muted-foreground">
              {open.spaceName}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              disabled={busy || workspace.readOnly}
              onClick={() => void begin()}
            >
              {open ? "Check out" : "Check in"}
            </Button>
            {step.kind === "locating" && (
              <output>
                Getting your location. Allow it when your phone asks.
              </output>
            )}
            {step.kind === "uploading" && (
              <output>Saving, {step.percent}%</output>
            )}
          </div>
          {workspace.readOnly && (
            <p className="mt-3 text-sm text-muted-foreground">
              This Workspace is read-only, so nobody can check in.
            </p>
          )}
          {step.kind === "no-location" && (
            <div
              role="alert"
              className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-500/15 dark:text-amber-100"
            >
              <p>
                Your location is required to {open ? "check out" : "check in"}.
                Allow location for this site in your browser settings, then try
                again.
              </p>
              <div className="mt-3">
                <Button type="button" onClick={() => void begin()}>
                  Try location again
                </Button>
              </div>
            </div>
          )}
          {step.kind === "camera" && (
            <CameraCapture
              onCapture={(file) => void onShot(file, step.place)}
              onCancel={() => setStep({ kind: "idle" })}
            />
          )}
          {step.kind === "error" && (
            <p
              role="alert"
              className="mt-4 text-sm text-red-700 dark:text-red-300"
            >
              {step.message}
            </p>
          )}
          <h3 className="mt-6 text-sm font-medium">Your day</h3>
          {mine === null ? (
            <p className="mt-2 text-sm text-muted-foreground">Loading</p>
          ) : mine.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No check-ins on this day.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-black/5 dark:divide-white/10">
              {mine.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm"
                >
                  <span>
                    {timeLabel(r.checkInAt, zone)} to{" "}
                    {r.checkOutAt ? timeLabel(r.checkOutAt, zone) : "now"}
                  </span>
                  <span className="text-muted-foreground">
                    {durationLabel(r.durationMinutes)}
                  </span>
                  <FlagChips flags={r.flags} />
                  <CorrectedNote record={r} zone={zone} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {canReview(role) && (
        <div className={CARD}>
          <h2 className="text-lg font-light">
            {role === "head" ? "Your Space" : "Every Space"}
          </h2>
          {rows === null ? (
            <p className="mt-2 text-sm text-muted-foreground">Loading</p>
          ) : rows.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Nobody checked in on this day.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-normal">Person</th>
                    <th className="py-2 pr-4 font-normal">Space</th>
                    <th className="py-2 pr-4 font-normal">In</th>
                    <th className="py-2 pr-4 font-normal">Out</th>
                    <th className="py-2 pr-4 font-normal">Time on site</th>
                    <th className="py-2 pr-4 font-normal">Notes</th>
                    <th className="py-2 font-normal">Photo and place</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr
                      key={r.id}
                      className="border-t border-black/5 dark:border-white/10"
                    >
                      <td className="py-2 pr-4">{r.personName}</td>
                      <td className="py-2 pr-4">{r.spaceName}</td>
                      <td className="py-2 pr-4">
                        {timeLabel(r.checkInAt, zone)}
                      </td>
                      <td className="py-2 pr-4">
                        {r.checkOutAt
                          ? timeLabel(r.checkOutAt, zone)
                          : "Still open"}
                      </td>
                      <td className="py-2 pr-4">
                        {durationLabel(r.durationMinutes)}
                      </td>
                      <td className="py-2 pr-4">
                        <FlagChips flags={r.flags} />
                        <CorrectedNote record={r} zone={zone} />
                      </td>
                      <td className="py-2">
                        <div className="flex flex-col gap-2">
                          {(["in", "out"] as const).map((side) => {
                            const label =
                              side === "in" ? "Check in" : "Check out";
                            const hasPhoto = side === "in" || r.outPhoto;
                            const place =
                              side === "in" ? r.inLocation : r.outLocation;
                            if (!hasPhoto && !place) return null;
                            return (
                              <div
                                key={side}
                                className="flex flex-wrap items-center gap-2"
                              >
                                <span className="w-20 text-muted-foreground">
                                  {label}
                                </span>
                                {hasPhoto && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    aria-label={`View ${label.toLowerCase()} photo of ${r.personName}`}
                                    onClick={() =>
                                      void showPhoto(
                                        r.id,
                                        side,
                                        `${r.personName}, ${label.toLowerCase()}`,
                                      )
                                    }
                                  >
                                    View photo
                                  </Button>
                                )}
                                {place && (
                                  <a
                                    className={buttonVariants({
                                      variant: "outline",
                                      size: "sm",
                                    })}
                                    href={mapUrl(place)}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`Open ${label.toLowerCase()} place of ${r.personName} in Google Maps`}
                                  >
                                    Open in Google Maps
                                  </a>
                                )}
                              </div>
                            );
                          })}
                          {role === "admin" && !workspace.readOnly && (
                            <div>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => setFixing(r)}
                              >
                                Correct times
                              </Button>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {fixing && (
        <CorrectDialog
          workspaceId={workspace.id}
          record={fixing}
          zone={zone}
          onClose={() => setFixing(null)}
          onSaved={() => {
            setFixing(null);
            void load();
          }}
        />
      )}

      <Dialog open={photo !== null} onOpenChange={(o) => !o && setPhoto(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{photo?.label}</DialogTitle>
            <DialogDescription>
              This link stops working in 5 minutes.
            </DialogDescription>
          </DialogHeader>
          {photo && (
            // biome-ignore lint/performance/noImgElement: a short signed link, not a CDN image
            <img
              src={photo.url}
              alt={`Attendance photo, ${photo.label}`}
              className="max-h-[70vh] w-full rounded-xl object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </DataPage>
  );
}
