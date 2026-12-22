import type { ComponentType, SVGProps } from "react";
import type { Role } from "@/lib/nav";
import {
  AssistantIcon,
  AttendanceIcon,
  HomeIcon,
  MembersIcon,
  NotificationsIcon,
  ReportsIcon,
  ReviewIcon,
  SettingsIcon,
  SpacesIcon,
  TasksIcon,
} from "./icons";

/**
 * The navigation the rail sidebar shows, per role.
 *
 * It lives next to the component rather than in `@/lib/nav` because it carries the
 * SVG Repo icons and the badge keys this design needs. The hrefs are the app's
 * existing routes. `@/lib/nav` still owns the phone tab bar and `labelForPath`.
 */

export type RailIcon = ComponentType<SVGProps<SVGSVGElement>>;

/** Counts the shell can pass in; a row with a key shows a badge when its count is above 0. */
export type BadgeKey = "review" | "tasks" | "notifications";
export type BadgeTone = "amber" | "green";

export type RailNavItem = {
  label: string;
  href: string;
  icon: RailIcon;
  badge?: { key: BadgeKey; tone: BadgeTone };
  /** Greyed, not hidden, when the Workspace has AI turned off. */
  disabledBy?: "ai";
};

export type RailNavGroup = { label: string; items: RailNavItem[] };

const NOTIFICATIONS: RailNavItem = {
  label: "Notifications",
  href: "/dashboard/notifications",
  icon: NotificationsIcon,
  badge: { key: "notifications", tone: "green" },
};
const SETTINGS: RailNavItem = {
  label: "Settings",
  href: "/dashboard/settings",
  icon: SettingsIcon,
};
const ASSISTANT: RailNavItem = {
  label: "Assistant",
  href: "/dashboard/assistant",
  icon: AssistantIcon,
  disabledBy: "ai",
};
const REVIEW: RailNavItem = {
  label: "Review queue",
  href: "/dashboard/review",
  icon: ReviewIcon,
  badge: { key: "review", tone: "amber" },
};

const RAIL_NAV: Record<Role, RailNavGroup[]> = {
  admin: [
    {
      label: "Work",
      items: [
        { label: "Dashboard", href: "/dashboard", icon: HomeIcon },
        { label: "Tasks", href: "/dashboard/tasks", icon: TasksIcon },
        REVIEW,
      ],
    },
    {
      label: "People",
      items: [
        { label: "Spaces", href: "/dashboard/spaces", icon: SpacesIcon },
        { label: "Members", href: "/dashboard/members", icon: MembersIcon },
        {
          label: "Attendance",
          href: "/dashboard/attendance",
          icon: AttendanceIcon,
        },
        { label: "Materials", href: "/dashboard/materials", icon: SpacesIcon },
        { label: "Deliveries", href: "/dashboard/deliveries", icon: TasksIcon },
        { label: "Orders", href: "/dashboard/orders", icon: ReportsIcon },
        { label: "Summaries", href: "/dashboard/summaries", icon: ReviewIcon },
      ],
    },
    {
      label: "Insight",
      items: [ASSISTANT],
    },
    { label: "Account", items: [NOTIFICATIONS, SETTINGS] },
  ],
  head: [
    {
      label: "My work",
      items: [
        { label: "Dashboard", href: "/dashboard", icon: HomeIcon },
        { label: "My reports", href: "/dashboard/reports", icon: ReportsIcon },
        {
          label: "Tasks",
          href: "/dashboard/tasks",
          icon: TasksIcon,
          badge: { key: "tasks", tone: "amber" },
        },
        {
          label: "Attendance",
          href: "/dashboard/attendance",
          icon: AttendanceIcon,
        },
        { label: "Materials", href: "/dashboard/materials", icon: SpacesIcon },
        { label: "Deliveries", href: "/dashboard/deliveries", icon: TasksIcon },
        { label: "Orders", href: "/dashboard/orders", icon: ReportsIcon },
        { label: "Summaries", href: "/dashboard/summaries", icon: ReviewIcon },
      ],
    },
    {
      label: "My space",
      items: [
        REVIEW,
        { label: "My Space", href: "/dashboard/space", icon: SpacesIcon },
      ],
    },
    {
      label: "Insight",
      items: [ASSISTANT],
    },
    { label: "Account", items: [NOTIFICATIONS, SETTINGS] },
  ],
  staff: [
    {
      label: "My work",
      items: [
        { label: "Dashboard", href: "/dashboard", icon: HomeIcon },
        { label: "My reports", href: "/dashboard/reports", icon: ReportsIcon },
        {
          label: "Tasks",
          href: "/dashboard/tasks",
          icon: TasksIcon,
          badge: { key: "tasks", tone: "amber" },
        },
        {
          label: "Attendance",
          href: "/dashboard/attendance",
          icon: AttendanceIcon,
        },
        { label: "Materials", href: "/dashboard/materials", icon: SpacesIcon },
        { label: "Deliveries", href: "/dashboard/deliveries", icon: TasksIcon },
        { label: "Orders", href: "/dashboard/orders", icon: ReportsIcon },
      ],
    },
    {
      label: "Insight",
      items: [ASSISTANT],
    },
    { label: "Account", items: [NOTIFICATIONS, SETTINGS] },
  ],
};

export function railNavFor(role: Role): RailNavGroup[] {
  return RAIL_NAV[role];
}

/** Exact match for the home route, prefix match for everything under it. */
export function isActive(href: string, pathname: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  return pathname === href || pathname.startsWith(`${href}/`);
}
