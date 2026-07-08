import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileWarning, LayoutDashboard, LogOut, Moon, Radar, Search, Sun,
} from "lucide-react";
import { useTheme } from "../lib/theme";
import { useAuth } from "../lib/auth";

interface Command {
  id: string;
  label: string;
  hint: string;
  icon: React.ReactNode;
  run: () => void;
}

/**
 * ⌘K / Ctrl-K command palette. Fuzzy-ish substring filtering, full keyboard
 * navigation. The Linear/Vercel signature that makes navigation feel instant.
 */
export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toggle, theme } = useTheme();
  const { logout } = useAuth();

  const commands = useMemo<Command[]>(() => [
    { id: "dash", label: "Go to Dashboard", hint: "Overview", icon: <LayoutDashboard className="h-4 w-4" />, run: () => navigate("/") },
    { id: "reports", label: "Go to Reports", hint: "Moderation queue", icon: <FileWarning className="h-4 w-4" />, run: () => navigate("/reports") },
    { id: "scanner", label: "Open Scanner", hint: "Scan a URL or SMS", icon: <Radar className="h-4 w-4" />, run: () => navigate("/scanner") },
    { id: "theme", label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode", hint: "Appearance", icon: theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />, run: toggle },
    { id: "logout", label: "Log out", hint: "End session", icon: <LogOut className="h-4 w-4" />, run: logout },
  ], [navigate, toggle, theme, logout]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) =>
      (c.label + " " + c.hint).toLowerCase().includes(q));
  }, [query, commands]);

  // Global hotkey
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Reset + focus on open
  useEffect(() => {
    if (open) {
      setQuery(""); setActive(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => { setActive(0); }, [query]);

  if (!open) return null;

  const choose = (cmd: Command) => { cmd.run(); setOpen(false); };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, filtered.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === "Enter" && filtered[active]) { e.preventDefault(); choose(filtered[active]); }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[18vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setOpen(false)} />
      <div className="rise relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-white/10 dark:bg-ink-2">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 dark:border-white/10">
          <Search className="h-4.5 w-4.5 text-slate-400" aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Type a command or search…"
            className="w-full bg-transparent py-3.5 text-sm outline-none placeholder:text-slate-400"
          />
          <kbd className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] text-slate-400 dark:border-white/10">ESC</kbd>
        </div>
        <ul className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 && (
            <li className="px-3 py-6 text-center text-sm text-slate-400">No matching commands</li>
          )}
          {filtered.map((c, i) => (
            <li key={c.id}>
              <button
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(c)}
                className={
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors " +
                  (i === active
                    ? "bg-brand text-white"
                    : "text-slate-700 dark:text-slate-200")
                }
              >
                <span className={i === active ? "text-white" : "text-slate-400"}>{c.icon}</span>
                <span className="flex-1 font-medium">{c.label}</span>
                <span className={i === active ? "text-white/70" : "text-slate-400"}>{c.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
