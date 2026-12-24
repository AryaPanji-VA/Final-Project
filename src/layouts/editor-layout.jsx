import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router";
import {
  ArrowLeft,
  BookMarked,
  Compass,
  Feather,
  LayoutDashboard,
  Library,
  PanelLeft,
  ScrollText,
  Settings,
  Swords,
  UserRound,
  X,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { AccountMenu } from "@/components/shared/account-menu";

const NAV_KEY = "lorekeeper_editor_nav";

export function EditorLayout() {
  const { pathname } = useLocation();

  const [drawerPath, setDrawerPath] = useState(null);

  const [isNavPinned, setIsNavPinned] = useState(
    () => localStorage.getItem(NAV_KEY) === "open",
  );

  const isDrawerOpen = isNavPinned || drawerPath === pathname;

  const [chrome, setChrome] = useState({ title: "", overline: "", meta: "", status: null, actions: null, tools: null });

  useEffect(() => {
    localStorage.setItem(NAV_KEY, isNavPinned ? "open" : "closed");
  }, [isNavPinned]);

  function closeNav() {
    setDrawerPath(null);
    setIsNavPinned(false);
  }

  useEffect(() => {
    if (!isDrawerOpen) return undefined;

    function onKeyDown(event) {
      if (event.key === "Escape") closeNav();
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isDrawerOpen]);

  return (
    <div className="flex min-h-dvh bg-paper" style={{ "--editor-chrome": "90px" }}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:border focus:border-ink focus:bg-paper focus:px-4 focus:py-2 focus:text-[13px] focus:text-ink"
      >
        Skip to content
      </a>

      {isDrawerOpen ? (
        <div
          aria-hidden="true"
          onClick={closeNav}
          className="fixed inset-0 z-[45] bg-ink/40 lg:hidden"
        />
      ) : null}

      <aside
        id="editor-nav"
        aria-label="Workspace"
        inert={!isDrawerOpen || undefined}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[248px] max-w-[82vw] flex-col border-r border-border bg-surface",
          "transition-transform duration-200 ease-[var(--ease-editorial)] motion-reduce:transition-none",

          isDrawerOpen
            ? "translate-x-0 lg:static lg:h-dvh lg:translate-x-0"
            : "-translate-x-full lg:hidden",
        )}
      >
        <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-2">
          <Link to="/" className="flex min-w-0 items-center gap-2 px-1">
            <BookMarked className="size-[17px] shrink-0 text-brass" aria-hidden="true" />
            <span className="truncate type-display text-[15px] text-ink">Lorekeeper</span>
          </Link>

          <button
            type="button"
            onClick={closeNav}
            aria-label="Close navigation"
            className="flex size-10 items-center justify-center rounded-[3px] text-ink-muted hover:bg-paper-muted hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Editor sections" className="flex-1 overflow-y-auto px-2 py-4">
          <NavGroup label="Workspace">
            <NavItem to="/dashboard" icon={LayoutDashboard} label="Dashboard" />
            <NavItem to="/studio" icon={Feather} label="My Creations" end />
            <NavItem to="/library" icon={Library} label="My Library" />
            <NavItem to="/discover" icon={Compass} label="Discover" />
          </NavGroup>

          <NavGroup label="Create">
            <NavItem to="/studio/writing" icon={ScrollText} label="Writing Studio" />
            <NavItem to="/studio/worlds" icon={BookMarked} label="Worldbuilding" />
            <NavItem to="/studio/campaigns" icon={Swords} label="RPG Studio" />
          </NavGroup>

          <NavGroup label="Account">
            <NavItem to="/profile" icon={UserRound} label="Profile" />
            <NavItem to="/settings" icon={Settings} label="Settings" />
          </NavGroup>
        </nav>

        {
}
        <div className="shrink-0 space-y-1 border-t border-border p-2">
          <Link
            to="/studio/writing/new"
            className="flex h-10 items-center justify-center gap-2 rounded-[2px] bg-crimson text-[13px] font-medium text-onaccent transition-colors hover:bg-crimson-deep"
          >
            <Feather className="size-4" aria-hidden="true" />
            New Story
          </Link>

          <button
            type="button"
            onClick={() => setIsNavPinned((value) => !value)}
            aria-pressed={isNavPinned}
            className="flex h-10 w-full items-center gap-2 rounded-[2px] px-2 text-[12.5px] text-ink-muted transition-colors hover:bg-paper-muted hover:text-ink"
          >
            <PanelLeft className="size-4 shrink-0 text-ink-faint" aria-hidden="true" />
            {isNavPinned ? "Index opens on each visit" : "Keep index open on each visit"}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {}
        <div className="sticky top-0 z-40 border-b border-border bg-paper/95 backdrop-blur-[2px]">
          <div className="flex h-12 items-center gap-2 px-2 sm:px-4">
            <button
              type="button"
              onClick={() => (isDrawerOpen ? closeNav() : setDrawerPath(pathname))}
              aria-label={isDrawerOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={isDrawerOpen}
              aria-controls="editor-nav"
              className="flex size-9 shrink-0 items-center justify-center rounded-[3px] text-ink-muted transition-colors hover:bg-paper-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-arcane-bright"
            >
              <PanelLeft className="size-4" aria-hidden="true" />
            </button>

            <Link
              to="/studio/writing"
              aria-label="Close the editor"
              className="flex size-9 shrink-0 items-center justify-center rounded-[3px] text-ink-muted transition-colors hover:bg-paper-muted hover:text-ink"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>

            <EditorTrail title={chrome.title} meta={chrome.meta} />

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {chrome.status}
              {chrome.actions}
              <AccountMenu />
            </div>
          </div>
        </div>

        {}
        <div className="sticky top-[49px] z-30 border-b border-border bg-paper/95 backdrop-blur-[2px]">
          <div className="flex h-10 items-center gap-3 px-4 sm:px-6 lg:px-10">
            {chrome.overline ? (
              <p className="truncate type-meta text-brass">{chrome.overline}</p>
            ) : null}

            <div className="ml-auto flex shrink-0 items-center gap-1">{chrome.tools}</div>
          </div>
        </div>

        {

}
        <main id="main" className="flex-1">
          <div key={pathname} className="page-enter mx-auto w-full max-w-[68ch] px-5 pb-24 pt-10 sm:px-8 sm:pt-12">
            <Outlet context={{ setChrome }} />
          </div>
        </main>
      </div>
    </div>
  );
}

function EditorTrail({ title, meta }) {
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
      <ol className="flex min-w-0 items-center gap-1.5">
        <li className="min-w-0">
          <Link
            to="/studio/writing"
            className="block truncate text-[12.5px] text-ink-faint transition-colors hover:text-ink"
          >
            {title || "Writing Studio"}
          </Link>
        </li>

        {meta ? (
          <>
            <li aria-hidden="true" className="shrink-0 text-[12.5px] text-ink-faint/70">
              /
            </li>
            <li className="shrink-0">
              <span aria-current="page" className="type-num text-[12px] text-ink">
                {meta}
              </span>
            </li>
          </>
        ) : null}
      </ol>
    </nav>
  );
}

function NavGroup({ label, children }) {
  return (
    <div className="mb-5 last:mb-0">
      <p className="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
        {label}
      </p>
      {children}
    </div>
  );
}

function NavItem({ to, icon: Icon, label, end = false }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "relative flex h-10 items-center gap-2.5 rounded-[2px] px-2 text-[13.5px] transition-colors",
          isActive
            ? "bg-paper-muted text-ink"
            : "text-ink-muted hover:bg-paper-muted/60 hover:text-ink",
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={cn(
              "absolute inset-y-1.5 left-0 w-px bg-ink transition-opacity",
              isActive ? "opacity-100" : "opacity-0",
            )}
          />
          <Icon
            className={cn("size-4 shrink-0", isActive ? "text-crimson" : "text-ink-faint")}
            aria-hidden="true"
          />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
}
