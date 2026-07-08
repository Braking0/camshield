import type { ButtonHTMLAttributes, ReactNode } from "react";
import { SearchX } from "lucide-react";

/* ------------------------------------------------------------------ Card */

export function Card({
  children, className = "",
}: { children: ReactNode; className?: string }) {
  return (
    <div
      className={
        "rounded-2xl border border-slate-200/80 bg-white shadow-sm " +
        "dark:border-white/10 dark:bg-ink-2 " + className
      }
    >
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------- Badge */

const badgeTones = {
  green: "bg-brand-soft text-brand-strong dark:bg-brand/15 dark:text-emerald-300",
  amber: "bg-amber-soft text-amber dark:bg-amber/15 dark:text-amber-300",
  red: "bg-danger-soft text-danger dark:bg-danger/15 dark:text-red-300",
  slate: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300",
} as const;

export type BadgeTone = keyof typeof badgeTones;

export function Badge({
  tone = "slate", children,
}: { tone?: BadgeTone; children: ReactNode }) {
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 " +
        "text-xs font-medium " + badgeTones[tone]
      }
    >
      {children}
    </span>
  );
}

export function statusTone(status: string): BadgeTone {
  if (status === "verified") return "green";
  if (status === "pending") return "amber";
  if (status === "rejected") return "red";
  return "slate";
}

export function riskTone(level: string): BadgeTone {
  if (level === "red") return "red";
  if (level === "amber") return "amber";
  if (level === "green") return "green";
  return "slate";
}

/* ---------------------------------------------------------------- Button */

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ghost" | "danger";
};

export function Button({
  variant = "primary", className = "", ...props
}: ButtonProps) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 " +
    "text-sm font-medium transition-colors disabled:opacity-50 " +
    "disabled:cursor-not-allowed";
  const styles = {
    primary:
      "bg-brand text-white hover:bg-brand-strong",
    ghost:
      "border border-slate-200 bg-transparent text-slate-700 " +
      "hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 " +
      "dark:hover:bg-white/5",
    danger:
      "bg-danger text-white hover:bg-red-700",
  } as const;
  return <button className={`${base} ${styles[variant]} ${className}`} {...props} />;
}

/* -------------------------------------------------------------- Skeleton */

export function Skeleton({ className = "" }: { className?: string }) {
  return (
    <div
      className={
        "animate-pulse rounded-lg bg-slate-200/70 dark:bg-white/10 " + className
      }
    />
  );
}

/* ------------------------------------------------------------ EmptyState */

export function EmptyState({
  title, hint,
}: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-14 text-center">
      <SearchX className="h-8 w-8 text-slate-400" aria-hidden />
      <p className="font-medium text-slate-600 dark:text-slate-300">{title}</p>
      {hint && <p className="text-sm text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}
