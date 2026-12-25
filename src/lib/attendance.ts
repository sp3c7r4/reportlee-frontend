import { type ApiResult, api } from "./api.ts";
import type { Role } from "./me.ts";

/**
 * Attendance: `/workspaces/:wsId/attendance`. A person checks in and out with a photo and a
 * place, and the server stamps the time. Heads and Admins read the day. The photo goes from the
 * browser to the bucket on a signed link and is only ever shown through a short signed link.
 * Who may do what is the server's rule; these helpers only decide what the screen offers.
 */

export type Place = { latitude: number; longitude: number; accuracy: number };

export type AttendanceRecord = {
  id: string;
  spaceId: string;
  spaceName: string;
  checkInAt: string;
  checkOutAt: string | null;
  durationMinutes: number | null;
  open: boolean;
  flags: string[];
  inLocation: Place | null;
  outLocation: Place | null;
  outPhoto: boolean;
  corrections: Correction[];
};

export type ShiftTimes = { checkInAt: string; checkOutAt: string | null };

export type Correction = {
  byName: string;
  reason: string;
  at: string;
  before: ShiftTimes;
};

export type CorrectionBody = {
  checkInAt?: string;
  checkOutAt?: string;
  reason: string;
};

export type AttendanceRow = AttendanceRecord & {
  membershipId: string;
  personName: string;
};

export type Page<T> = { items: T[]; nextCursor: string | null };

export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const FLAG_LABEL: Record<string, string> = {
  no_location: "No location",
  weak_location: "Weak location",
  out_no_location: "No location at check out",
  out_weak_location: "Weak location at check out",
};

export function flagLabel(flag: string): string {
  return FLAG_LABEL[flag] ?? "Check this record";
}

export function durationLabel(minutes: number | null): string {
  if (minutes === null) return "Still open";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

/** A map link for a place. The numbers are ours and never typed by a person. */
export function mapUrl(place: Place): string {
  return `https://www.google.com/maps?q=${place.latitude},${place.longitude}`;
}

/** Staff and Heads record their own attendance. An Admin has no Space, so they only review. */
export function canRecord(role: Role): boolean {
  return role === "staff" || role === "head";
}

export function canReview(role: Role): boolean {
  return role === "head" || role === "admin";
}

/** Why a chosen photo cannot be used, before any request is made. */
export function photoProblem(file: {
  type: string;
  size: number;
}): string | null {
  if (!PHOTO_TYPES.includes(file.type)) return "Use a JPEG, PNG or WebP photo.";
  if (file.size > PHOTO_MAX_BYTES) return "The photo must be 5 MB or smaller.";
  if (file.size === 0) return "That photo is empty. Take it again.";
  return null;
}

/** The place the phone reported, in the shape the server takes, or null when it gave none. */
export function toPlace(
  coords: { latitude: number; longitude: number; accuracy: number } | null,
): Place | null {
  if (!coords) return null;
  const { latitude, longitude, accuracy } = coords;
  if (![latitude, longitude, accuracy].every(Number.isFinite)) return null;
  return { latitude, longitude, accuracy };
}

/** Today as YYYY-MM-DD in the given zone. */
export function today(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

/** `YYYY-MM-DD` as people read it. */
export function dayLabel(day: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${day}T00:00:00Z`));
}

export function timeLabel(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

/** An instant as the value of a `datetime-local` field, read in the given zone. */
export function toLocalInput(iso: string, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("sv-SE", {
    timeZone,
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(iso));
  return parts.replace(" ", "T");
}

/** A `datetime-local` value typed in the given zone, as the instant the server takes. */
export function zonedToIso(value: string, timeZone: string): string {
  const wall = Date.parse(`${value}:00Z`);
  const offset = (at: number) =>
    Date.parse(`${toLocalInput(new Date(at).toISOString(), timeZone)}:00Z`) -
    at;
  /* @info - Twice, so a time just after a clock change takes the offset that applies to it. */
  return new Date(wall - offset(wall - offset(wall))).toISOString();
}

/** Only the times that were changed, or null when none was. */
export function correctionBody(
  before: ShiftTimes,
  typed: { checkIn: string; checkOut: string },
  timeZone: string,
  reason: string,
): CorrectionBody | null {
  const changed = (value: string, was: string | null) =>
    value !== "" && value !== (was ? toLocalInput(was, timeZone) : "");
  const body: CorrectionBody = { reason: reason.trim() };
  if (changed(typed.checkIn, before.checkInAt))
    body.checkInAt = zonedToIso(typed.checkIn, timeZone);
  if (changed(typed.checkOut, before.checkOutAt))
    body.checkOutAt = zonedToIso(typed.checkOut, timeZone);
  return body.checkInAt || body.checkOutAt ? body : null;
}

export const createAttendanceApi = (client: typeof api) => {
  const base = (workspaceId: string) => `/workspaces/${workspaceId}/attendance`;
  return {
    presign: (
      workspaceId: string,
      file: { type: string; size: number },
    ): Promise<ApiResult<{ uploadUrl: string; key: string }>> =>
      client.post(`${base(workspaceId)}/photo/presign`, {
        contentType: file.type,
        size: file.size,
      }),
    checkIn: (workspaceId: string, photoKey: string, location: Place) =>
      client.post<AttendanceRecord>(`${base(workspaceId)}/check-in`, {
        photoKey,
        location,
      }),
    checkOut: (workspaceId: string, photoKey: string, location: Place) =>
      client.post<AttendanceRecord>(`${base(workspaceId)}/check-out`, {
        photoKey,
        location,
      }),
    mine: (workspaceId: string, from: string, to: string) =>
      client.get<Page<AttendanceRecord>>(
        `${base(workspaceId)}/me?from=${from}&to=${to}`,
      ),
    review: (workspaceId: string, from: string, to: string, cursor?: string) =>
      client.get<Page<AttendanceRow>>(
        `${base(workspaceId)}/?from=${from}&to=${to}${cursor ? `&cursor=${cursor}` : ""}`,
      ),
    correct: (workspaceId: string, id: string, body: CorrectionBody) =>
      client.patch<AttendanceRow>(`${base(workspaceId)}/${id}`, body),
    photo: (workspaceId: string, id: string, side: "in" | "out") =>
      client.get<{ url: string; expiresInSeconds: number }>(
        `${base(workspaceId)}/${id}/photo?side=${side}`,
      ),
  };
};

export const attendanceApi = createAttendanceApi(api);
