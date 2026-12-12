/**
 * The shape of everything the Admin overview shows, plus sample data for the preview.
 *
 * The components take these types as props and fetch nothing, so the page that owns
 * the data (the home screen) decides where the numbers come from.
 */

export type CycleBar = {
  /** Short label under the bar, for example "9 Dec". */
  label: string;
  /** Reports submitted in that cycle or day. */
  value: number;
  /** True for the cycle that is still open; drawn lighter and labelled. */
  open?: boolean;
};

export type StatusKey = "approved" | "review" | "sentBack" | "missing";

export type StatusSlice = { key: StatusKey; label: string; value: number };

export type AdminOverviewData = {
  firstName: string;
  /** For example "Fri 17:00". */
  closesAt: string;
  expected: number;
  submitted: number;
  awaitingReview: number;
  /** 0 to 100, over the last 8 cycles. Null when nothing has been submitted yet. */
  onTimeRate: number | null;
  /** Null when the viewer may not see the roster (Staff): the card hides. */
  activeMembers: number | null;
  /** Bars for the Week view (one per cycle) and the Day view (one per day). */
  bars: { week: CycleBar[]; day: CycleBar[] };
  status: StatusSlice[];
};

export const SAMPLE_OVERVIEW: AdminOverviewData = {
  firstName: "Amaka",
  closesAt: "Fri 17:00",
  expected: 24,
  submitted: 18,
  awaitingReview: 12,
  onTimeRate: 92,
  activeMembers: 48,
  bars: {
    week: [
      { label: "21 Oct", value: 20 },
      { label: "28 Oct", value: 22 },
      { label: "4 Nov", value: 19 },
      { label: "11 Nov", value: 23 },
      { label: "18 Nov", value: 21 },
      { label: "25 Nov", value: 24 },
      { label: "2 Dec", value: 22 },
      { label: "9 Dec", value: 18, open: true },
    ],
    day: [
      { label: "Wed", value: 2 },
      { label: "Thu", value: 4 },
      { label: "Fri", value: 7 },
      { label: "Sat", value: 1 },
      { label: "Sun", value: 0 },
      { label: "Mon", value: 3 },
      { label: "Tue", value: 1 },
      { label: "Today", value: 0, open: true },
    ],
  },
  status: [
    { key: "approved", label: "Approved", value: 4 },
    { key: "review", label: "Awaiting review", value: 12 },
    { key: "sentBack", label: "Sent back", value: 2 },
    { key: "missing", label: "Not submitted", value: 6 },
  ],
};
