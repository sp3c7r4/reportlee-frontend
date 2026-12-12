"use client";

import { Geist } from "next/font/google";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { SearchIcon } from "./icons";
import {
  type BadgeKey,
  type BadgeTone,
  isActive,
  type RailNavItem,
  railNavFor,
} from "./rail-nav";

/**
 * The sidebar with a workspace rail: a slim column of workspace logos on the left
 * (like Slack or Discord) and the navigation panel beside it.
 *
 * Light and dark both come from the `.dark` class the dashboard shell already puts
 * on its root (see globals.css: `@custom-variant dark (&:is(.dark *))`), so this
 * component reads no theme state of its own. Every colour has a `dark:` partner.
 *
 * Design rules it keeps: no borders, no shadows, Geist in two weights only
 * (Regular for primary text, Light for secondary text), and colour only where it
 * means something (the active workspace ring and the count badges).
 *
 * It is presentational: data comes in as props, so the same component renders in
 * the shell (see `connected-rail-sidebar.tsx`) and on the preview page.
 */

const geist = Geist({
  subsets: ["latin"],
  weight: ["300", "400"],
  display: "swap",
});

export type RailWorkspace = {
  id: string;
  name: string;
  /** A square or round logo. Without one the rail shows the first letter. */
  logoUrl?: string;
};

export type RailUser = {
  name: string;
  avatarUrl?: string;
};

export type NextDue = {
  title: string;
  /** For example "Fri 12 Dec, 17:00". */
  when: string;
  done: number;
  total: number;
};

export type RailSidebarProps = {
  /** The viewer's role in the active Workspace. Named memberRole, not role, so it never reads as an ARIA attribute. */
  memberRole: Role;
  /** The role as the person reads it, for example "Workspace Admin". */
  roleLabel: string;
  workspaces: RailWorkspace[];
  activeWorkspaceId: string;
  onSelectWorkspace?: (id: string) => void;
  onAddWorkspace?: () => void;
  /** A line under the workspace name, for example the Space or the branch. */
  context?: string | null;
  user: RailUser;
  onOpenAccount?: () => void;
  pathname: string;
  counts?: Partial<Record<BadgeKey, number>>;
  aiFeatures?: boolean;
  onSearch?: () => void;
  /** "Ctrl K" or "⌘ K"; the connected wrapper picks the platform's modifier. */
  searchHint?: string;
  /** Staff and Heads of Space: the next report they owe. */
  nextDue?: NextDue | null;
  /** The brand lock-up at the top of the panel. Defaults to the word Reportlee. */
  brand?: ReactNode;
  /** Collapsed shows the rail alone, so every workspace stays one click away. */
  collapsed?: boolean;
  /** The yellow window dot becomes the collapse button when this is given. */
  onToggleCollapsed?: () => void;
  /** Replaces the avatar button, e.g. with the app's account menu (theme switch, sign out). */
  account?: ReactNode;
  className?: string;
};

export function RailSidebar(props: RailSidebarProps) {
  const { collapsed = false, className } = props;
  return (
    <div
      className={cn(
        geist.className,
        "flex h-full overflow-hidden rounded-3xl bg-white text-[#111114] antialiased dark:bg-[#212226] dark:text-white",
        className,
      )}
    >
      <WorkspaceRail {...props} />
      {!collapsed && <Panel {...props} />}
    </div>
  );
}

/* ------------------------------------------------------------------ rail */

function WorkspaceRail({
  workspaces,
  activeWorkspaceId,
  onSelectWorkspace,
  onAddWorkspace,
  user,
  onOpenAccount,
  collapsed,
  onToggleCollapsed,
  account,
}: RailSidebarProps) {
  return (
    <div className="flex w-[72px] shrink-0 flex-col items-center bg-[#eef0f4] pt-[27px] pb-5 dark:bg-[#18191c]">
      {/* Window controls, as in the desktop app frame. Decorative. */}
      <div className="flex items-center gap-[5px]">
        <span
          aria-hidden="true"
          className="size-[9px] rounded-full bg-[#ff5f57]"
        />
        {onToggleCollapsed ? (
          /* @info - The old sidebar owned the only collapse button, so without this nothing could collapse the rail. */
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            className="relative size-[9px] rounded-full bg-[#febc2e] before:absolute before:-inset-2 before:content-['']"
          />
        ) : (
          <span
            aria-hidden="true"
            className="size-[9px] rounded-full bg-[#febc2e]"
          />
        )}
        <span
          aria-hidden="true"
          className="size-[9px] rounded-full bg-[#28c840]"
        />
      </div>

      <nav
        aria-label="Workspaces"
        className="mt-[27px] flex flex-col items-center gap-4"
      >
        {workspaces.map((ws) => {
          const active = ws.id === activeWorkspaceId;
          return (
            <button
              key={ws.id}
              type="button"
              title={ws.name}
              aria-label={ws.name}
              aria-current={active ? "true" : undefined}
              onClick={() => onSelectWorkspace?.(ws.id)}
              className={cn(
                "size-10 shrink-0 rounded-full outline-offset-[3px] transition-[outline-color]",
                active
                  ? "outline-2 outline-[#ff6b2c] outline-solid"
                  : "outline-2 outline-transparent outline-solid hover:outline-[#ff6b2c]/35",
              )}
            >
              <WorkspaceMark ws={ws} />
            </button>
          );
        })}

        <button
          type="button"
          onClick={onAddWorkspace}
          aria-label="Create or join a workspace"
          title="Create or join a workspace"
          className="grid size-10 place-items-center rounded-full bg-white font-light text-[#5b5d63] text-[22px] leading-none hover:text-[#111114] dark:bg-[#212226] dark:text-[#a6a8ae] dark:hover:text-white"
        >
          +
        </button>
      </nav>

      {account ? (
        <div className="mt-auto">{account}</div>
      ) : (
        <button
          type="button"
          onClick={onOpenAccount}
          aria-label={`Account: ${user.name}`}
          title={user.name}
          className="mt-auto"
        >
          <Avatar name={user.name} url={user.avatarUrl} size={36} />
        </button>
      )}
    </div>
  );
}

function WorkspaceMark({ ws }: { ws: RailWorkspace }) {
  if (ws.logoUrl) {
    return (
      // A plain img: workspace logos come from user uploads on any host.
      // biome-ignore lint/performance/noImgElement: user-uploaded logo, any origin
      <img
        src={ws.logoUrl}
        alt=""
        className="size-10 rounded-full object-cover"
      />
    );
  }
  return (
    <span className="grid size-10 place-items-center rounded-full bg-white text-[#5b5d63] text-[15px] dark:bg-[#212226] dark:text-[#a6a8ae]">
      {workspaceLetter(ws.name)}
    </span>
  );
}

/**
 * Branches of one company share the first word ("Arthurite Ghana", "Arthurite UK"),
 * so the last word tells them apart better than the first letter would.
 */
function workspaceLetter(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return (words[words.length - 1] ?? "?").charAt(0).toUpperCase();
}

function Avatar({
  name,
  url,
  size,
}: {
  name: string;
  url?: string;
  size: number;
}) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
  if (url) {
    return (
      // biome-ignore lint/performance/noImgElement: user-uploaded avatar, any origin
      <img
        src={url}
        alt=""
        style={{ width: size, height: size }}
        className="rounded-full object-cover"
      />
    );
  }
  return (
    <span
      style={{ width: size, height: size }}
      className="grid place-items-center rounded-full bg-[#dfe2e8] text-[#111114] text-[12.5px] dark:bg-[#3a3c42] dark:text-white"
    >
      {initials}
    </span>
  );
}

/* ----------------------------------------------------------------- panel */

function Panel({
  memberRole,
  roleLabel,
  workspaces,
  activeWorkspaceId,
  context,
  pathname,
  counts,
  aiFeatures = true,
  onSearch,
  searchHint = "Ctrl K",
  nextDue,
  brand,
}: RailSidebarProps) {
  const workspace = workspaces.find((ws) => ws.id === activeWorkspaceId);
  const groups = railNavFor(memberRole);

  return (
    <div className="flex min-w-0 flex-1 flex-col px-4">
      <div className="mt-5 flex h-6 items-center gap-[9px]">
        {brand ?? (
          <span className="text-[16px] tracking-[-0.01em]">Reportlee</span>
        )}
      </div>

      <div className="mt-[22px] px-2.5">
        <div className="truncate text-[16px] tracking-[-0.01em]">
          {workspace?.name ?? "Workspace"}
        </div>
        <div className="mt-[3px] font-light text-[#6f7177] text-[12px] dark:text-[#8f9198]">
          {[context, roleLabel].filter(Boolean).join(" · ")}
        </div>
      </div>

      <button
        type="button"
        onClick={onSearch}
        aria-label={`Search. Shortcut ${searchHint}`}
        className="mt-4 flex h-10 items-center gap-[11px] rounded-xl bg-[#f7f8fb] pr-2 pl-2.5 text-left hover:bg-[#f1f2f6] dark:bg-[#2a2b30] dark:hover:bg-[#303137]"
      >
        <SearchIcon className="size-5 shrink-0 text-[#5b5d63] dark:text-[#a6a8ae]" />
        <span className="flex-1 font-light text-[#6f7177] text-[14px] dark:text-[#8f9198]">
          Search
        </span>
        <kbd className="flex h-6 items-center rounded-md bg-white px-[7px] font-light font-sans text-[#5b5d63] text-[11.5px] dark:bg-[#3a3c42] dark:text-[#a6a8ae]">
          {searchHint}
        </kbd>
      </button>

      <nav
        aria-label="Main"
        className="-mx-1 mt-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2"
      >
        {groups.map((group, index) => (
          <div key={group.label} className={index === 0 ? "mt-3.5" : "mt-5"}>
            <div className="px-2.5 pb-1 text-[#6f7177] text-[10.5px] uppercase tracking-[0.12em] dark:text-[#8f9198]">
              {group.label}
            </div>
            <ul>
              {group.items.map((item) => (
                <li key={item.href + item.label}>
                  <NavRow
                    item={item}
                    active={isActive(item.href, pathname)}
                    count={item.badge ? counts?.[item.badge.key] : undefined}
                    disabled={item.disabledBy === "ai" && !aiFeatures}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {nextDue && <NextDueCard due={nextDue} />}
    </div>
  );
}

function NavRow({
  item,
  active,
  count,
  disabled,
}: {
  item: RailNavItem;
  active: boolean;
  count?: number;
  disabled: boolean;
}) {
  const Icon = item.icon;
  const body = (
    <>
      <Icon className="size-5 shrink-0" />
      <span className="flex-1 truncate">{item.label}</span>
      {item.badge && count ? (
        <Badge tone={item.badge.tone} value={count} />
      ) : null}
    </>
  );
  const base =
    "my-px flex h-[38px] items-center gap-[11px] rounded-[10px] px-2.5 text-[14.5px] tracking-[-0.005em]";

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        title="Turned off in this Workspace's settings"
        className={cn(
          base,
          "cursor-not-allowed text-[#5b5d63]/45 dark:text-[#a6a8ae]/40",
        )}
      >
        {body}
      </span>
    );
  }

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        base,
        "transition-colors",
        active
          ? "bg-[#f3f4f8] text-[#111114] dark:bg-[#2d2e34] dark:text-white"
          : "font-light text-[#5b5d63] hover:bg-[#f7f8fb] hover:text-[#111114] dark:text-[#a6a8ae] dark:hover:bg-[#28292e] dark:hover:text-white",
      )}
    >
      {body}
    </Link>
  );
}

function Badge({ tone, value }: { tone: BadgeTone; value: number }) {
  return (
    <span
      className={cn(
        "flex h-5 min-w-[22px] items-center justify-center rounded-[10px] px-1.5 text-[11px] leading-none",
        tone === "amber"
          ? "bg-[#fbbf24] text-[#3b2a00]"
          : "bg-[#b9f56b] text-[#1d3a00]",
      )}
    >
      {value > 99 ? "99+" : value}
    </span>
  );
}

function NextDueCard({ due }: { due: NextDue }) {
  const pct = due.total > 0 ? Math.round((due.done / due.total) * 100) : 0;
  return (
    <div className="mb-4 rounded-[14px] bg-[#f7f8fb] px-2.5 pt-[13px] pb-[14px] dark:bg-[#2a2b30]">
      <div className="text-[#6f7177] text-[10.5px] uppercase tracking-[0.12em] dark:text-[#8f9198]">
        Next due
      </div>
      <div className="mt-1.5 text-[13.5px] tracking-[-0.01em]">{due.title}</div>
      <div className="mt-0.5 font-light text-[#5b5d63] text-[11.5px] dark:text-[#a6a8ae]">
        {due.when}
      </div>
      <div
        className="mt-2.5 h-1 rounded-sm bg-[#e6e7ea] dark:bg-[#34363b]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={due.total}
        aria-valuenow={due.done}
        aria-label={`${due.done} of ${due.total} sections written`}
      >
        <div
          className="h-1 rounded-sm bg-[#ff6b2c]"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1.5 font-light text-[#6f7177] text-[11px] dark:text-[#8f9198]">
        {due.done} of {due.total} sections written
      </div>
    </div>
  );
}
