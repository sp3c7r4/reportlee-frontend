"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SearchOverlay } from "@/components/search/search-panel";
import { type ApiResult, api } from "@/lib/api";
import { writeCookie } from "@/lib/cookies";
import { type FrameState, frameState } from "@/lib/frame";
import {
  type Me,
  type Membership,
  me as meApi,
  type Session,
  type Workspace,
} from "@/lib/me";
import { sidebarCookie, type Theme, themeCookie } from "@/lib/theme";
import { hasSession } from "@/lib/tokens";
import { cn } from "@/lib/utils";
import { ShellDrawer } from "./drawer";
import { ConnectedFloatingHeader } from "./header/connected-floating-header";
import { ConnectedRailSidebar } from "./rail/connected-rail-sidebar";
import { SetupBanner } from "./setup-banner";
import { ShellContext, type ShellContextValue } from "./shell-context";
import { TabBar } from "./tab-bar";

/** Never drawn: only a fallback while the switcher resolves an unknown workspace. */
const EMPTY_WORKSPACE: Workspace = {
  id: "",
  name: "",
  slug: "",
  memberCount: 0,
  plan: "starter",
  memberLimit: null,
  aiFeatures: false,
  timeZone: "UTC",
  locationTagging: false,
  readOnly: false,
};

type DashboardShellProps = {
  /** Read on the server from the cookie, so the first paint is already right. */
  initialTheme: Theme;
  initialCollapsed: boolean;
  children: React.ReactNode;
};

/**
 * The signed-in frame.
 *
 * The tokens live in localStorage, so the person cannot be read on the server: the frame
 * asks the API on mount and draws one of five states until it knows. Nothing here is a
 * guard. A role decides which navigation to draw; whether a person may open a page is the
 * server's answer on every request.
 */
export function DashboardShell({
  initialTheme,
  initialCollapsed,
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const [theme, setThemeState] = useState<Theme>(initialTheme);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [portalContainer, setPortalContainer] = useState<HTMLDivElement | null>(
    null,
  );
  const [actionSlot, setActionSlot] = useState<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  /* null means "not answered yet", which frameState reads as loading. */
  const [meResult, setMeResult] = useState<ApiResult<Me> | null>(null);
  const [sessionResult, setSessionResult] = useState<ApiResult<Session> | null>(
    null,
  );
  /** The membership the person picked this session, over the stored one. */
  const [pickedId, setPickedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    /* No token means no session, and asking anyway buys two 401s and two console errors
     * for an answer already known. */
    if (!hasSession()) {
      const none = { ok: false as const, message: "No session." };
      setMeResult(none);
      setSessionResult(none);
      return;
    }
    setMeResult(null);
    setSessionResult(null);
    const [person, session] = await Promise.all([
      meApi.fetchMe(),
      meApi.fetchMemberships(),
    ]);
    setMeResult(person);
    setSessionResult(session);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  /* Another tab can sign in or sign out. Without this, this tab keeps drawing a frame for
   * a session that no longer exists until the next request fails. */
  useEffect(() => {
    const onStorage = () => void load();
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [load]);

  /* A refresh that fails clears the pair in the client. Without this, the person would
   * sit on a frame that can no longer load anything until they reloaded by hand. */
  useEffect(() => {
    api.setUnauthorizedHandler(() => router.replace("/login"));
  }, [router]);

  const state = frameState({
    me: meResult,
    memberships: sessionResult,
    hasSession: hasSession(),
  });

  useEffect(() => {
    if (state.kind === "signed-out") router.replace("/login");
    if (state.kind === "no-membership") router.replace("/onboarding");
  }, [state.kind, router]);

  // Read once after paint: a ref callback would run on every render and flicker the
  // overlays between containers.
  useEffect(() => {
    setPortalContainer(rootRef.current);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function setTheme(next: Theme) {
    setThemeState(next);
    if (typeof window !== "undefined") {
      writeCookie(themeCookie(next, window.location.hostname));
    }
  }

  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    // Remembered on the device, so the rail opens the way it was left.
    writeCookie(sidebarCookie(next));
  }

  const ready = state.kind === "ready" ? state : null;

  const memberships = useMemo(() => ready?.memberships ?? [], [ready]);
  const workspaces = useMemo(() => ready?.workspaces ?? [], [ready]);

  const active = useMemo(() => {
    if (!ready) return null;
    if (!pickedId) return ready.active;
    const picked = memberships.find((entry) => entry.id === pickedId);
    if (!picked) return ready.active;
    const workspace = workspaces.find(
      (entry) => entry.id === picked.workspaceId,
    );
    return workspace ? { membership: picked, workspace } : ready.active;
  }, [ready, pickedId, memberships, workspaces]);

  /** Switch the frame now; the stored choice follows, and a failure costs only that. */
  function selectMembership(membershipId: string) {
    // Choosing the Workspace you are already in is not a switch, and not a write.
    if (membershipId === active?.membership.id) return;
    setPickedId(membershipId);
    const next = memberships.find((entry) => entry.id === membershipId);
    if (next) void meApi.setLastWorkspace(next.workspaceId);
  }

  const workspaceFor = useMemo(
    () => (candidate: Membership) =>
      workspaces.find((entry) => entry.id === candidate.workspaceId) ??
      workspaces[0] ??
      EMPTY_WORKSPACE,
    [workspaces],
  );

  return (
    <div
      ref={rootRef}
      data-slot="dashboard-shell"
      className={cn(
        // `dark` re-declares the surface, ink and hairline tokens, so the one class
        // carries the theme for the frame and for every portal rendered inside it.
        /* @info - A soft grey, not the surface white or near-black, so the three floating panels (rail, header, overview) sit on one calm ground. */
        "min-h-dvh text-ink tabular-nums",
        /* The `dark:` variant only matches inside `.dark`, never the element carrying it, so the ground is chosen here. */
        theme === "dark" ? "dark bg-[#2b2c31]" : "bg-[#e4e7ed]",
      )}
    >
      {state.kind !== "ready" ? (
        <FrameNotice
          state={state}
          onRetry={() => void load()}
          onSignIn={() => router.replace("/login")}
        />
      ) : active ? (
        <Frame
          drawerOpen={drawerOpen}
          searchOpen={searchOpen}
          closeDrawer={() => setDrawerOpen(false)}
          closeSearch={() => setSearchOpen(false)}
          value={{
            user: state.user,
            membership: active.membership,
            workspace: active.workspace,
            memberships,
            workspaceFor,
            selectMembership,
            portalContainer,
            assignActionSlot: setActionSlot,
            actionSlot,
            theme,
            setTheme,
            collapsed,
            toggleCollapsed,
            openDrawer: () => setDrawerOpen(true),
            closeDrawer: () => setDrawerOpen(false),
            openSearch: () => setSearchOpen(true),
            searchOpen,
            closeSearch: () => setSearchOpen(false),
          }}
        >
          {children}
        </Frame>
      ) : (
        <FrameNotice
          state={{
            kind: "failed",
            message: "We could not open your workspace.",
          }}
          onRetry={() => void load()}
          onSignIn={() => router.replace("/login")}
        />
      )}
    </div>
  );
}

/** The frame with a person in it. Only ever rendered for `ready`. */
function Frame({
  children,
  value,
  drawerOpen,
  searchOpen,
  closeDrawer,
  closeSearch,
}: {
  children: React.ReactNode;
  value: ShellContextValue;
  drawerOpen: boolean;
  searchOpen: boolean;
  closeDrawer: () => void;
  closeSearch: () => void;
}) {
  return (
    <ShellContext.Provider value={value}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-3 focus:py-2 focus:text-[13px] focus:text-surface"
      >
        Skip to content
      </a>

      <div className="flex min-h-dvh">
        <aside
          className={cn(
            "hidden shrink-0 p-3 transition-[width] duration-300 ease-out motion-reduce:transition-none lg:block",
            value.collapsed ? "w-[96px]" : "w-[376px]",
          )}
        >
          <div className="sticky top-3 h-[calc(100dvh-1.5rem)]">
            <ConnectedRailSidebar />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <SetupBanner />
          <div className="pt-3 pr-3 pl-1.5">
            <ConnectedFloatingHeader />
          </div>
          <main
            id="main"
            tabIndex={-1}
            className="min-w-0 flex-1 pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0"
          >
            {children}
          </main>
        </div>
      </div>

      <TabBar />
      <ShellDrawer open={drawerOpen} onOpenChange={closeDrawer} />
      <SearchOverlay open={searchOpen} onClose={closeSearch} />
    </ShellContext.Provider>
  );
}

/**
 * What the frame shows while it does not know who is here, cannot reach the API, or is
 * about to navigate away. A reserved, quiet block rather than a spinner, so the way in is
 * not a white flash.
 */
function FrameNotice({
  state,
  onRetry,
  onSignIn,
}: {
  state: Exclude<FrameState, { kind: "ready" }>;
  onRetry: () => void;
  onSignIn: () => void;
}) {
  const kind = state.kind;
  const message = state.kind === "failed" ? state.message : undefined;
  if (kind === "loading") {
    return (
      <div
        aria-busy="true"
        aria-live="polite"
        className="flex min-h-dvh items-center justify-center"
      >
        <span className="sr-only">Loading your workspace</span>
        <div className="w-full max-w-[420px] animate-pulse px-6">
          <div className="mb-3 h-3 w-24 rounded-full bg-hairline" />
          <div className="mb-2 h-7 w-64 rounded-lg bg-hairline" />
          <div className="h-4 w-40 rounded-full bg-hairline" />
        </div>
      </div>
    );
  }

  if (kind === "failed") {
    return (
      <div
        role="alert"
        className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center"
      >
        <p className="text-[15px] text-muted-foreground">
          {message ?? "We could not load your workspace."}
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="min-h-11 rounded-xl bg-ink px-4 font-medium text-[14px] text-surface"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={onSignIn}
            className="min-h-11 rounded-xl border border-hairline px-4 font-medium text-[14px]"
          >
            Sign in again
          </button>
        </div>
      </div>
    );
  }

  /* Signed out, or no membership: a redirect is already in flight. */
  return (
    <div
      aria-busy="true"
      className="flex min-h-dvh items-center justify-center"
    >
      <span className="sr-only">
        {kind === "no-membership"
          ? "Setting up your workspace"
          : "Signing you in"}
      </span>
    </div>
  );
}
