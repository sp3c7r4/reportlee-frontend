"use client";

import {
  ArchiveIcon,
  CheckmarkCircle02Icon,
  Delete02Icon,
  Mail01Icon,
  PlusSignIcon,
  UserAdd01Icon,
  UserBlock01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useShell } from "@/components/dashboard/shell-context";
import { SegmentedControl } from "@/components/tasks/kanban/kanban";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Invitation, RosterMember, SpaceSummary } from "@/data/members";
import { ROLE_LABEL } from "@/data/viewer";
import {
  members as membersApi,
  toInvitation,
  toRosterMember,
  toSpaceSummary,
} from "@/lib/members";
import type { Role } from "@/lib/nav";
import {
  archiveGuard,
  deactivateGuard,
  inviteRules,
  roleChangeGuard,
  seatUsage,
  spaceNameProblem,
  type Viewer,
} from "@/lib/people";
import { cn } from "@/lib/utils";
import { SpacePanel } from "./space-screen";

/* @info - Every control here is tidy, not a guard: the server repeats each rule. The
   disabled states carry their sentence so nobody is left guessing. */

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function PersonAvatar({ name }: { name: string }) {
  return (
    <Avatar className="size-8 shrink-0 rounded-md shadow-none after:rounded-md">
      <AvatarFallback className="rounded-md bg-white text-[10.5px] font-medium text-ink/70 dark:bg-[#212226]">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}

const ACTION_TONE = {
  neutral:
    "bg-white text-ink/75 hover:bg-[#eef0f3] dark:bg-[#212226] dark:hover:bg-[#34363c]",
  danger: "bg-[#d42a2f] text-white hover:bg-[#bd2428]",
  success: "bg-success/10 text-success hover:bg-success/15",
  info: "bg-[#5558f0] text-white hover:bg-[#4649dc]",
} as const;

function RowAction({
  tone,
  onClick,
  disabled,
  title,
  children,
}: {
  tone: keyof typeof ACTION_TONE;
  onClick: () => void;
  disabled?: boolean;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        "min-h-11 whitespace-nowrap rounded-xl px-3 text-[12.5px] disabled:opacity-40 sm:min-h-9",
        ACTION_TONE[tone],
      )}
    >
      {children}
    </button>
  );
}

/* @info - Fallback until the card is measured: the page size is then worked out from the room the card has, so no
   scrollbar appears inside it. */
const FALLBACK_PAGE_SIZE = 8;
const MIN_pageSize = 3;

type Filter = "all" | "staff" | "head" | "admin" | "invited";

export function MembersScreen() {
  const { membership, workspace, user } = useShell();
  const viewer: Viewer = {
    membershipId: membership.id,
    role: membership.role,
    space: membership.space,
  };
  const rules = inviteRules(viewer);
  /* @info - Staff have no roster to read; the server refuses them. Say so instead of drawing empty totals. */
  const noAccess = membership.role === "staff";

  const [members, setMembers] = useState<RosterMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  /** The Spaces a person can be moved into, read here so the dialog has them. */
  const [spaces, setSpaces] = useState<SpaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** One action at a time; the control that fired it is disabled until it answers. */
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [inviting, setInviting] = useState(false);
  const [moving, setMoving] = useState<RosterMember | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  /* The two lists are read together: a pending invitation takes a seat, so a roster alone
   * would report the wrong seat count. */
  const load = useCallback(async () => {
    setLoading(true);
    const [roster, invites] = await Promise.all([
      membersApi.listMembers(workspace.id),
      membersApi.listInvitations(workspace.id),
    ]);
    setLoading(false);
    if (!roster.ok) {
      setLoadError(roster.message);
      return;
    }
    if (!invites.ok) {
      setLoadError(invites.message);
      return;
    }
    setMembers(roster.data.map(toRosterMember));
    setInvitations(invites.data.map((row) => toInvitation(row)));
    setLoadError(null);
    /* The Space list is only needed by the move dialog, so a failure there does not
     * block the roster: the dialog simply has nothing to offer. */
    const spaceList = await membersApi.listSpaces(workspace.id);
    if (spaceList.ok) setSpaces(spaceList.data.map(toSpaceSummary));
  }, [workspace.id]);

  useEffect(() => {
    if (!noAccess) void load();
  }, [load, noAccess]);

  /** A write, then the list it changed. The server decides the result. */
  async function write(
    call: () => Promise<{ ok: boolean; message?: string }>,
    done: string,
  ) {
    setBusy(true);
    const result = await call();
    setBusy(false);
    if (!result.ok) {
      setNotice(result.message ?? "That did not work. Try again.");
      return false;
    }
    await load();
    setNotice(done);
    return true;
  }

  const activeAdmins = members.filter(
    (member) => member.role === "admin" && member.active,
  ).length;
  const pending = invitations.filter(
    (invitation) => !invitation.expired,
  ).length;
  const seats = seatUsage({
    memberLimit: workspace.memberLimit,
    members: members.filter((member) => member.active).length,
    invitations: pending,
  });

  /* @info - The card never grows with the list: rows are paged, and the page size is fixed so the panel
     stays level with the sidebar. */
  const [page, setPage] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  const [pageSize, setPageSize] = useState(FALLBACK_PAGE_SIZE);

  // biome-ignore lint/correctness/useExhaustiveDependencies: the list mounts when loading ends, so the observer must attach then
  useEffect(() => {
    const node = area.current;
    if (!node) return;
    const fit = () => {
      /* @info - Below lg the page itself scrolls, so the card is as tall as its rows and cannot size the page. */
      if (!window.matchMedia("(min-width: 1024px)").matches) {
        setPageSize(FALLBACK_PAGE_SIZE);
        return;
      }
      const head =
        node.querySelector("thead")?.getBoundingClientRect().height ?? 44;
      const row =
        node.querySelector("tbody tr")?.getBoundingClientRect().height ?? 61;
      setPageSize(
        Math.max(MIN_pageSize, Math.floor((node.clientHeight - head) / row)),
      );
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => observer.disconnect();
  }, [loading]);

  const rows = useMemo(() => {
    const people = members.filter((member) => {
      if (filter === "all") return true;
      if (filter === "invited") return false;
      return member.role === filter;
    });
    const invites = filter === "all" || filter === "invited" ? invitations : [];
    return { people, invites };
  }, [filter, invitations, members]);

  const total = rows.people.length + rows.invites.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount - 1);
  const from = current * pageSize;
  const pagePeople = rows.people.slice(from, from + pageSize);
  const pageInvites = rows.invites.slice(
    Math.max(0, from - rows.people.length),
    Math.max(0, from + pageSize - rows.people.length),
  );

  if (noAccess) {
    return (
      <SpacePanel>
        <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
          Members
        </h1>
        <p className="mt-2 max-w-[60ch] font-light text-[#5b5d63] text-[14px] leading-[1.6] dark:text-[#a6a8ae]">
          Members belong to Admins and Heads of Space. Ask your Workspace Admin
          if you need to see or change who is in the Workspace.
        </p>
      </SpacePanel>
    );
  }

  return (
    <SpacePanel fit>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
            Members
          </h1>
          <p className="mt-2 font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            {members.filter((member) => member.active).length} active ·{" "}
            {seats.limit === null
              ? "no member limit on this plan"
              : `${seats.used} of ${seats.limit} seats used, pending invitations included`}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Button
            onClick={() => setInviting(true)}
            disabled={rules.roles.length === 0 || busy}
            className="flex h-10 items-center gap-2 rounded-xl bg-[#111114] px-4 text-[13.5px] text-white hover:bg-black disabled:opacity-40 dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5]"
          >
            <HugeiconsIcon icon={UserAdd01Icon} className="size-4" />
            Invite members
          </Button>
          {rules.reason ? (
            <p className="max-w-[240px] text-right text-[11.5px] text-ink/50">
              {rules.reason}
            </p>
          ) : null}
        </div>
      </header>

      {loading ? (
        <output className="mt-3 block text-[12.5px] text-ink/60">
          Loading members...
        </output>
      ) : null}

      {loadError ? (
        <div role="alert" className="mt-3 flex items-center gap-3">
          <p className="text-[12.5px] text-ink">{loadError}</p>
          <Button
            variant="ghost"
            onClick={() => void load()}
            className="min-h-9 rounded-md px-2 text-[12.5px]"
          >
            Try again
          </Button>
        </div>
      ) : null}

      {seats.atLimit ? (
        <p className="mt-2 text-[12.5px] text-warning">
          This plan is full.{" "}
          <Link href="/dashboard/settings/billing" className="underline">
            Upgrade to add more people
          </Link>
          .
        </p>
      ) : null}

      <div className="mt-6 flex">
        <SegmentedControl
          value={filter}
          onChange={(next) => {
            setFilter(next);
            setPage(0);
          }}
          options={[
            { value: "all", label: "All" },
            { value: "staff", label: "Staff" },
            { value: "head", label: "Heads" },
            { value: "admin", label: "Admins" },
            { value: "invited", label: "Invited" },
          ]}
        />
      </div>

      {notice ? (
        <p className="mt-4 rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] dark:bg-[#2a2b30]">
          {notice}
        </p>
      ) : null}

      <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-[#f6f7f9] dark:bg-[#2a2b30]">
        <div ref={area} className="min-h-0 flex-1 lg:overflow-y-auto">
          <Table className="sm:table-fixed">
            <TableHeader>
              <TableRow className="border-ink/[0.06] hover:bg-transparent">
                <TableHead className="h-11 px-[18px] font-normal text-[12.5px] text-ink/55">
                  Member
                </TableHead>
                <TableHead className="hidden h-11 w-[132px] px-[18px] font-normal text-[12.5px] text-ink/55 sm:table-cell">
                  Role
                </TableHead>
                <TableHead className="h-11 w-auto px-[18px] text-right font-normal text-[12.5px] text-ink/55 sm:w-[420px]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pagePeople.map((member) => {
                const isSelf = member.membershipId === membership.id;
                const demote = roleChangeGuard({
                  target: member,
                  nextRole: member.role === "admin" ? "staff" : "admin",
                  activeAdmins,
                });
                const deactivate = deactivateGuard({
                  target: member,
                  activeAdmins,
                });

                return (
                  <TableRow
                    key={member.membershipId}
                    className="border-ink/[0.06]"
                  >
                    <TableCell className="px-[18px] py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <PersonAvatar name={member.name} />
                        <div className="min-w-0">
                          <p className="truncate text-[13.5px] text-ink">
                            {member.name}
                            {isSelf ? (
                              <span className="ml-2 text-[11.5px] text-ink/45">
                                You
                              </span>
                            ) : null}
                            {member.active ? null : (
                              <span className="ml-2 text-[11.5px] text-ink/45">
                                Deactivated
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[11.5px] text-ink/50">
                            {member.space ?? "No Space"}
                          </p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell className="hidden px-[18px] py-3 text-[12.5px] text-ink/70 sm:table-cell">
                      {ROLE_LABEL[member.role]}
                    </TableCell>

                    <TableCell className="px-[18px] py-3">
                      <div className="flex flex-wrap items-center justify-start gap-1 sm:justify-end">
                        <RowAction
                          tone="neutral"
                          disabled={member.role === "admin"}
                          title={
                            member.role === "admin"
                              ? "An Admin belongs to no Space."
                              : "Change the Space this person reports into."
                          }
                          onClick={() => setMoving(member)}
                        >
                          Change Space
                        </RowAction>

                        <RowAction
                          tone={member.role === "admin" ? "neutral" : "info"}
                          disabled={!demote.allowed}
                          title={demote.reason ?? undefined}
                          onClick={() => {
                            const nextRole: Role =
                              member.role === "admin" ? "staff" : "admin";
                            void write(
                              () =>
                                membersApi.updateMember(
                                  workspace.id,
                                  member.membershipId,
                                  { role: nextRole },
                                ),
                              nextRole === "admin"
                                ? `${member.name} is now an Admin and belongs to no Space.`
                                : `${member.name} is now Staff.`,
                            );
                          }}
                        >
                          {member.role === "admin"
                            ? "Make Staff"
                            : "Make Admin"}
                        </RowAction>

                        <RowAction
                          tone={member.active ? "danger" : "success"}
                          disabled={!deactivate.allowed || isSelf}
                          title={
                            deactivate.reason ??
                            (isSelf
                              ? "You cannot deactivate yourself."
                              : undefined)
                          }
                          onClick={() => {
                            void write(
                              () =>
                                membersApi.updateMember(
                                  workspace.id,
                                  member.membershipId,
                                  { active: !member.active },
                                ),
                              member.active
                                ? `${member.name} was deactivated. Their Reports stay attributed.`
                                : `${member.name} is active again.`,
                            );
                          }}
                        >
                          {member.active ? (
                            <span className="inline-flex items-center gap-1.5">
                              <HugeiconsIcon
                                icon={UserBlock01Icon}
                                className="size-3.5"
                              />
                              Deactivate
                            </span>
                          ) : (
                            "Reactivate"
                          )}
                        </RowAction>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {pageInvites.map((invitation) => (
                <TableRow
                  key={invitation.id}
                  className="border-ink/[0.06] hover:bg-transparent"
                >
                  <TableCell className="px-[18px] py-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-md border border-ink/20 border-dashed text-[11px] text-ink/45">
                        ?
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] text-ink">
                          {invitation.email}
                        </p>
                        <p className="truncate text-[11.5px] text-ink/50">
                          {invitation.expired
                            ? "Invitation expired"
                            : "Invitation sent"}
                          {" · "}
                          {invitation.space ?? "No Space"}
                        </p>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="hidden px-[18px] py-3 text-[12.5px] text-ink/70 sm:table-cell">
                    {ROLE_LABEL[invitation.role]}
                  </TableCell>

                  <TableCell className="px-[18px] py-3">
                    <div className="flex items-center justify-end gap-1">
                      <RowAction
                        tone="neutral"
                        onClick={() => {
                          void write(
                            () =>
                              membersApi.resendInvitation(
                                workspace.id,
                                invitation.id,
                              ),
                            `Invitation to ${invitation.email} sent again. The old link no longer works.`,
                          );
                        }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <HugeiconsIcon
                            icon={Mail01Icon}
                            className="size-3.5"
                          />
                          Resend
                        </span>
                      </RowAction>
                      <RowAction
                        tone="danger"
                        onClick={() => {
                          void write(
                            () =>
                              membersApi.revokeInvitation(
                                workspace.id,
                                invitation.id,
                              ),
                            `Invitation to ${invitation.email} revoked. Its seat is free.`,
                          );
                        }}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <HugeiconsIcon
                            icon={Delete02Icon}
                            className="size-3.5"
                          />
                          Revoke
                        </span>
                      </RowAction>
                    </div>
                  </TableCell>
                </TableRow>
              ))}

              {rows.people.length === 0 && rows.invites.length === 0 ? (
                <TableRow className="border-ink/[0.06] hover:bg-transparent">
                  <TableCell
                    colSpan={3}
                    className="py-6 text-center text-[13px] text-ink/60"
                  >
                    Nobody matches this filter.
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </div>
        <nav
          aria-label="Members pages"
          className="flex shrink-0 items-center justify-between gap-3 border-ink/[0.06] border-t px-[18px] py-3 text-[13px]"
        >
          <p className="font-light text-[#5b5d63] dark:text-[#a6a8ae]">
            {total === 0
              ? "No results"
              : `${from + 1} to ${Math.min(from + pageSize, total)} of ${total}`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage(current - 1)}
              disabled={current === 0}
              className="h-9 rounded-xl bg-white px-3.5 hover:bg-[#eef0f3] disabled:opacity-40 dark:bg-[#212226] dark:hover:bg-[#34363c]"
            >
              Previous
            </button>
            <span className="min-w-[84px] text-center tabular-nums">
              Page {current + 1} of {pageCount}
            </span>
            <button
              type="button"
              onClick={() => setPage(current + 1)}
              disabled={current >= pageCount - 1}
              className="h-9 rounded-xl bg-white px-3.5 hover:bg-[#eef0f3] disabled:opacity-40 dark:bg-[#212226] dark:hover:bg-[#34363c]"
            >
              Next
            </button>
          </div>
        </nav>
      </div>

      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invite a member</DialogTitle>
            <DialogDescription>
              {seats.limit === null
                ? "This plan has no member limit."
                : `${seats.used} of ${seats.limit} seats are used, pending invitations included.`}
            </DialogDescription>
          </DialogHeader>
          <InviteForm
            roles={rules.roles}
            fixedSpace={rules.fixedSpace}
            spaces={spaces}
            atLimit={seats.atLimit}
            requester={user.name}
            onInvite={(email, role, chosenSpaceId) => {
              /* A Head's Space comes from the rules, an Admin picks one, and an Admin
               * invitation belongs to no Space at all. */
              const spaceId =
                role === "admin"
                  ? null
                  : (chosenSpaceId ??
                    spaces.find((space) => space.name === rules.fixedSpace)
                      ?.id ??
                    null);
              void write(
                () =>
                  membersApi.inviteMembers(workspace.id, [
                    { email, role, spaceId },
                  ]),
                `Invitation sent to ${email}. It expires in seven days.`,
              ).then((ok) => {
                if (ok) setInviting(false);
              });
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog
        open={moving !== null}
        onOpenChange={(open) => !open && setMoving(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Change Space</DialogTitle>
            <DialogDescription>
              This moves {moving?.name} into another Space. It is not a transfer
              of their Reports: everything they already wrote stays in{" "}
              {moving?.space ?? "no Space"}.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-1.5">
            {spaces
              .filter((space) => !space.archived)
              .map((space) => (
                <button
                  key={space.id}
                  type="button"
                  aria-pressed={moving?.space === space.name}
                  onClick={() => {
                    if (!moving) return;
                    void write(
                      () =>
                        membersApi.updateMember(
                          workspace.id,
                          moving.membershipId,
                          { spaceId: space.id },
                        ),
                      `${moving.name} now reports into ${space.name}. Earlier Reports stay where they were written.`,
                    ).then((ok) => {
                      if (ok) setMoving(null);
                    });
                  }}
                  className={cn(
                    "min-h-11 rounded-md border px-3 text-left text-[13px]",
                    moving?.space === space.name
                      ? "border-ink bg-surface-muted text-ink"
                      : "border-hairline text-ink/75 hover:bg-surface-muted",
                  )}
                >
                  {space.name}
                  {space.headMembershipId ? null : (
                    <span className="ml-2 text-[11.5px] text-ink/45">
                      No Head
                    </span>
                  )}
                </button>
              ))}
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setMoving(null)}
              className="min-h-11 rounded-md px-3 text-[13px]"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SpacePanel>
  );
}

function InviteForm({
  roles,
  fixedSpace,
  spaces,
  atLimit,
  requester,
  onInvite,
}: {
  roles: Role[];
  fixedSpace: string | null;
  spaces: SpaceSummary[];
  atLimit: boolean;
  requester: string;
  /** The Space is null only for an Admin invite, which belongs to none. */
  onInvite: (email: string, role: Role, spaceId: string | null) => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<Role>(roles[0] ?? "staff");
  const [spaceId, setSpaceId] = useState<string>("");
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <>
      <label className="block text-[12px] text-ink/60" htmlFor="invite-email">
        Email address
      </label>
      <input
        id="invite-email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        placeholder="name@example.com"
        className="min-h-11 w-full rounded-md border border-transparent bg-surface-muted px-3 text-[13px] text-ink outline-none focus-visible:border-ink/30"
      />

      <div>
        <p className="text-[12px] text-ink/60">Role</p>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {roles.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={role === option}
              onClick={() => setRole(option)}
              className={cn(
                "min-h-11 rounded-md border px-3 text-[12.5px]",
                role === option
                  ? "border-ink bg-ink text-surface"
                  : "border-hairline text-ink/70",
              )}
            >
              {ROLE_LABEL[option]}
            </button>
          ))}
        </div>
      </div>

      {fixedSpace === null && role !== "admin" ? (
        <div>
          <label className="text-[12px] text-ink/60" htmlFor="invite-space">
            Space
          </label>
          <select
            id="invite-space"
            value={spaceId}
            onChange={(event) => setSpaceId(event.target.value)}
            className="mt-1 min-h-11 w-full rounded-md border border-transparent bg-surface-muted px-3 text-[13px] text-ink outline-none focus-visible:border-ink/30"
          >
            <option value="">Choose a Space</option>
            {spaces
              .filter((space) => !space.archived)
              .map((space) => (
                <option key={space.id} value={space.id}>
                  {space.name}
                </option>
              ))}
          </select>
        </div>
      ) : null}

      <p className="text-[12px] text-ink/50">
        {fixedSpace
          ? `A Head of Space invites Staff into ${fixedSpace} only.`
          : `${requester} is inviting. The invitation expires in seven days.`}
      </p>

      {problem ? (
        <p className="text-[12.5px] text-destructive">{problem}</p>
      ) : null}

      <DialogFooter>
        <Button
          disabled={atLimit}
          onClick={() => {
            if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
              setProblem("Enter an email address.");
              return;
            }
            /* A Staff or Head invite has to name a Space: the API refuses one that does
             * not, because a person with no Space has nobody to review them. */
            if (role !== "admin" && !fixedSpace && !spaceId) {
              setProblem("Choose a Space for this role.");
              return;
            }
            onInvite(
              email.trim(),
              role,
              role === "admin" ? null : spaceId || null,
            );
          }}
          className="min-h-11 rounded-md bg-ink px-3 text-[13px] text-surface"
        >
          {atLimit ? "Plan is full" : "Send invitation"}
        </Button>
      </DialogFooter>
    </>
  );
}

export function SpacesScreen() {
  const { workspace } = useShell();
  const [spaces, setSpaces] = useState<SpaceSummary[]>([]);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  /* A card needs its member count and its Head, which live on two endpoints. */
  const load = useCallback(async () => {
    setLoading(true);
    const [spaceList, members] = await Promise.all([
      membersApi.listSpaces(workspace.id),
      membersApi.listMembers(workspace.id),
    ]);
    setLoading(false);
    if (!spaceList.ok) {
      setLoadError(spaceList.message);
      return;
    }
    if (!members.ok) {
      setLoadError(members.message);
      return;
    }
    setSpaces(spaceList.data.map(toSpaceSummary));
    setRoster(members.data.map(toRosterMember));
    setLoadError(null);
  }, [workspace.id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function write(
    call: () => Promise<{ ok: boolean; message?: string }>,
    done: string,
  ) {
    setBusy(true);
    const result = await call();
    setBusy(false);
    if (!result.ok) {
      setNotice(result.message ?? "That did not work. Try again.");
      return false;
    }
    await load();
    setNotice(done);
    return true;
  }

  return (
    <SpacePanel>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[34px] leading-[1.1] tracking-[-0.02em]">
            Spaces
          </h1>
          <p className="mt-2 max-w-[640px] font-light text-[#5b5d63] text-[14px] dark:text-[#a6a8ae]">
            Each Space reports on its own. A Space with no Head sends its
            Reports to Admins. A Workspace can have up to 50 Spaces.
          </p>
        </div>
        <Button
          onClick={() => setCreating(true)}
          className="flex h-10 items-center gap-2 rounded-xl bg-[#111114] px-4 text-[13.5px] text-white hover:bg-black dark:bg-white dark:text-[#111114] dark:hover:bg-[#f1f2f5]"
        >
          <HugeiconsIcon icon={PlusSignIcon} className="size-4" />
          Create space
        </Button>
      </header>

      {loading ? (
        <output className="mt-3 block text-[12.5px] text-ink/60">
          Loading Spaces...
        </output>
      ) : null}

      {loadError ? (
        <div role="alert" className="mt-3 flex items-center gap-3">
          <p className="text-[12.5px] text-ink">{loadError}</p>
          <Button
            variant="ghost"
            onClick={() => void load()}
            className="min-h-9 rounded-md px-2 text-[12.5px]"
          >
            Try again
          </Button>
        </div>
      ) : null}

      {notice ? (
        <p className="mt-5 rounded-xl bg-[#f6f7f9] px-4 py-3 text-[13px] dark:bg-[#2a2b30]">
          {notice}
        </p>
      ) : null}

      {!loading && !loadError && spaces.length === 0 ? (
        <p className="mt-3 text-[12.5px] text-ink/60">
          No Spaces yet. Create the first one to start collecting reports.
        </p>
      ) : null}

      <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {spaces.map((space) => {
          const membersHere = roster.filter(
            (member) => member.space === space.name && member.active,
          );
          const head = roster.find(
            (member) => member.membershipId === space.headMembershipId,
          );
          const archive = archiveGuard({ space, members: membersHere.length });

          return (
            <section
              key={space.id}
              className={cn(
                "rounded-2xl bg-[#f6f7f9] p-[18px] dark:bg-[#2a2b30]",
                space.archived && "opacity-70",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-[16px]">
                    <Link
                      href={`/dashboard/spaces/${space.id}`}
                      className="hover:underline"
                    >
                      {space.name}
                    </Link>
                  </h2>
                  <p className="mt-1 flex items-center gap-1.5 truncate font-light text-[#5b5d63] text-[13px] dark:text-[#a6a8ae]">
                    {head ? (
                      <>
                        <PersonAvatar name={head.name} />
                        {head.name}
                      </>
                    ) : (
                      "No Head, reviewed by Admins"
                    )}
                  </p>
                </div>
                {space.archived ? (
                  <span className="rounded-md bg-white px-2 py-0.5 text-[11px] text-ink/55 dark:bg-[#212226]">
                    Archived
                  </span>
                ) : null}
              </div>

              <p className="mt-4 text-[13px] text-ink/65">
                {membersHere.length}{" "}
                {membersHere.length === 1 ? "member" : "members"}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <RowAction
                  tone="neutral"
                  disabled={space.archived || !archive.allowed}
                  title={archive.reason ?? undefined}
                  onClick={() => {
                    void write(
                      () =>
                        membersApi.updateSpace(workspace.id, space.id, {
                          archived: true,
                        }),
                      `${space.name} archived. Its Reports stay readable.`,
                    );
                  }}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <HugeiconsIcon icon={ArchiveIcon} className="size-3.5" />
                    Archive
                  </span>
                </RowAction>
                {space.archived ? (
                  <RowAction
                    tone="success"
                    onClick={() => {
                      void write(
                        () =>
                          membersApi.updateSpace(workspace.id, space.id, {
                            archived: false,
                          }),
                        `${space.name} restored.`,
                      );
                    }}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <HugeiconsIcon
                        icon={CheckmarkCircle02Icon}
                        className="size-3.5"
                      />
                      Restore
                    </span>
                  </RowAction>
                ) : null}
              </div>
              {archive.allowed || space.archived ? null : (
                <p className="mt-2 text-[11.5px] text-ink/45">
                  {archive.reason}
                </p>
              )}
            </section>
          );
        })}
      </div>

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create space</DialogTitle>
            <DialogDescription>
              A Space groups the people who report together. Until you appoint a
              Head, its Reports go to the Workspace Admins.
            </DialogDescription>
          </DialogHeader>
          <CreateSpaceForm
            spaces={spaces}
            onCreate={(name) => {
              void write(async () => {
                const created = await membersApi.createSpace(
                  workspace.id,
                  name,
                );
                if (!created.ok) return created;
                return { ok: true };
              }, `${name} created. Add people to it, then appoint a Head so its Reports have an owner.`).then(
                (ok) => {
                  if (ok) setCreating(false);
                },
              );
            }}
          />
        </DialogContent>
      </Dialog>
    </SpacePanel>
  );
}

/* @info - No Head field. The server accepts a Head only from the Space's own Members, and a new Space has none,
 * so offering one here always failed with HEAD_INVALID. A Head is appointed on the Space once people are in it. */
function CreateSpaceForm({
  spaces,
  onCreate,
}: {
  spaces: SpaceSummary[];
  onCreate: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <>
      <label className="block text-[12px] text-ink/60" htmlFor="space-name">
        Space name
      </label>
      <input
        id="space-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Logistics"
        className="min-h-11 w-full rounded-md border border-transparent bg-surface-muted px-3 text-[13px] text-ink outline-none focus-visible:border-ink/30"
      />

      {problem ? (
        <p className="text-[12.5px] text-destructive">{problem}</p>
      ) : null}

      <DialogFooter>
        <Button
          onClick={() => {
            const nameError = spaceNameProblem(name, spaces);
            if (nameError) {
              setProblem(nameError);
              return;
            }
            onCreate(name.trim());
          }}
          className="min-h-11 rounded-md bg-ink px-3 text-[13px] text-surface"
        >
          Create space
        </Button>
      </DialogFooter>
    </>
  );
}
