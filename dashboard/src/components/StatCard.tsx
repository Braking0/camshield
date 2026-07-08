import type { ReactNode } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "./ui";
import { useCountUp } from "../lib/useCountUp";
import { nf } from "../lib/format";

interface StatCardProps {
  label: string;
  value: number;
  /** Render the animated value; defaults to plain number formatting. */
  render?: (v: number) => string;
  icon: ReactNode;
  /** % change vs the previous period, e.g. +0.12. Omit to hide. */
  delta?: number;
  /** Whether an increase is good (scans) or bad (threats). */
  increaseIsGood?: boolean;
  spark?: { v: number }[];
  className?: string;
}

export function StatCard({
  label, value, render = (v) => nf.format(v), icon, delta,
  increaseIsGood = true, spark, className = "",
}: StatCardProps) {
  const animated = useCountUp(value);
  const up = (delta ?? 0) >= 0;
  const good = up === increaseIsGood;

  return (
    <Card className={"group relative overflow-hidden p-5 transition-shadow hover:shadow-md " + className}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
          <p className="tnum mt-1 font-display text-3xl font-semibold tracking-tight">
            {render(animated)}
          </p>
          {delta !== undefined && (
            <p
              className={
                "mt-1 inline-flex items-center gap-1 text-xs font-medium " +
                (good
                  ? "text-brand-strong dark:text-emerald-300"
                  : "text-danger dark:text-red-300")
              }
            >
              {up ? <TrendingUp className="h-3.5 w-3.5" aria-hidden />
                  : <TrendingDown className="h-3.5 w-3.5" aria-hidden />}
              {Math.abs(delta * 100).toFixed(0)}% vs previous period
            </p>
          )}
        </div>
        <div className="rounded-xl bg-brand-soft p-2.5 text-brand-strong dark:bg-brand/15 dark:text-emerald-300">
          {icon}
        </div>
      </div>

      {spark && spark.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 opacity-60">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={spark} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={`spark-${label}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-brand)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--color-brand)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <Area
                type="monotone" dataKey="v" stroke="var(--color-brand)"
                strokeWidth={1.5} fill={`url(#spark-${label})`} isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
