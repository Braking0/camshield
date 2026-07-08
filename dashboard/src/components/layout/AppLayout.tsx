import { useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  FileWarning, LayoutDashboard, LogOut, Menu, Moon, Radar,
  Activity, Search, ShieldAlert, ShieldCheck, Sparkles, Sun, X,
} from "lucide-react";
import { useAuth } from "../../lib/auth";
import { useTheme } from "../../lib/theme";
import { CommandPalette } from "../CommandPalette";

const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/reports", label: "Reports", icon: FileWarning },
  { to: "/scanner", label: "Scanner", icon: Radar },
  { to: "/assistant", label: "Assistant", icon: Sparkles },
  { to: "/threat-intel", label: "Threat Intel", icon: ShieldAlert },
  { to: "/soc", label: "SOC", icon: Activity },
];

const TITLES: Record<string, string> = {
  "/": "Threat overview",
  "/reports": "Community reports",
  "/scanner": "Live scanner",
  "/assistant": "AI assistant",
  "/threat-intel": "Community threat intelligence",
  "/soc": "Security operations center",
};

function NavItems({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Main">
      {NAV.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium " +
            "transition-colors " +
            (isActive
              ? "bg-brand text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5")
          }
        >
          <Icon className="h-4.5 w-4.5" aria-hidden />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function SidebarInner({ onNavigate }: { onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  return (
    <div className="flex h-full flex-col py-5">
      <div className="mb-6 flex items-center gap-2.5 px-5">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand text-white">
          <ShieldCheck className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="font-display text-base font-semibold leading-none tracking-tight">
            CamShield
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Fraud intelligence</p>
        </div>
      </div>

      <NavItems onNavigate={onNavigate} />

      <div className="mt-auto border-t border-slate-200/70 px-5 pt-4 dark:border-white/10">
        <p className="truncate text-sm font-medium">{user?.username}</p>
        <p className="text-xs capitalize text-slate-400">{user?.role}</p>
        <button
          onClick={logout}
          className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm
                     text-slate-600 transition-colors hover:bg-slate-100
                     dark:text-slate-300 dark:hover:bg-white/5"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Log out
        </button>
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const { pathname } = useLocation();
  const title = TITLES[pathname] ?? "CamShield";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <CommandPalette />
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen border-r border-slate-200/70
                        bg-white dark:border-white/10 dark:bg-ink-2 lg:block">
        <SidebarInner />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl dark:bg-ink-2">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-2 text-slate-500
                         hover:bg-slate-100 dark:hover:bg-white/10"
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarInner onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        {/* Sticky topbar */}
        <header
          className="sticky top-0 z-30 flex items-center gap-3 border-b
                     border-slate-200/70 bg-paper/80 px-4 py-3 backdrop-blur
                     dark:border-white/10 dark:bg-ink/80 sm:px-6"
        >
          <button
            onClick={() => setOpen(true)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100
                       dark:hover:bg-white/10 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display text-lg font-semibold tracking-tight">
            {title}
          </h1>
          <div className="ml-auto flex items-center gap-2">
            {/* ⌘K hint — dispatches the same shortcut the palette listens for */}
            <button
              onClick={() =>
                window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))
              }
              className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2
                         text-sm text-slate-400 transition-colors hover:bg-slate-50
                         dark:border-white/10 dark:hover:bg-white/5 sm:flex"
              aria-label="Open command palette"
            >
              <Search className="h-4 w-4" />
              <span>Search</span>
              <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] dark:border-white/10">
                &#8984;K
              </kbd>
            </button>
            <button
              onClick={toggle}
              className="rounded-xl border border-slate-200 p-2 text-slate-500
                         transition-colors hover:bg-slate-50 dark:border-white/10
                         dark:text-slate-300 dark:hover:bg-white/5"
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            >
              {theme === "dark"
                ? <Sun className="h-4.5 w-4.5" />
                : <Moon className="h-4.5 w-4.5" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>

        <footer className="px-6 pb-6 text-center text-xs text-slate-400">
          CamShield · AI-powered fraud detection for Cameroon
        </footer>
      </div>
    </div>
  );
}
