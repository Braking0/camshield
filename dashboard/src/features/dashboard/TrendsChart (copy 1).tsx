import { useState } from "react";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card, Skeleton } from "../../components/ui";
import { useTrends } from "./hooks";
import { shortDate } from "../../lib/format";

const RANGES = [
  { label: "7d", days: 7 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
];

export function TrendsChart() {
  const [days, setDays] = useState(30);
  const { data, isLoading } = useTrends(days);
  const series = data?.data.series ?? [];

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">
            Scans &amp; threats
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Detections over time
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-200 p-0.5 dark:border-white/10">
          {RANGES.map((r) => (
            <button
              key={r.days}
              onClick={() => setDays(r.days)}
              className={
                "rounded-lg px-3 py-1 text-xs font-medium transition-colors " +
                (days === r.days
                  ? "bg-brand text-white"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200")
              }
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 4, right: 6, bottom: 0, left: -18 }}>
              <defs>
                <linearGradient id="g-scans" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-brand)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--color-brand)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="g-threats" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-danger)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--color-danger)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-slate-200 dark:text-white/5" vertical={false} />
              <XAxis
                dataKey="day" tickFormatter={shortDate} minTickGap={28}
                tick={{ fontSize: 11 }} stroke="currentColor"
                className="text-slate-400" tickLine={false} axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11 }} stroke="currentColor"
                className="text-slate-400" tickLine={false} axisLine={false}
                width={44}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: 12, border: "1px solid rgba(148,163,184,0.25)",
                  fontSize: 12, background: "var(--color-ink-2, #fff)",
                }}
                labelFormatter={(d) => shortDate(String(d))}
              />
              <Area
                type="monotone" dataKey="scans" name="Scans"
                stroke="var(--color-brand)" strokeWidth={2} fill="url(#g-scans)"
              />
              <Area
                type="monotone" dataKey="threats" name="Threats"
                stroke="var(--color-danger)" strokeWidth={2} fill="url(#g-threats)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
