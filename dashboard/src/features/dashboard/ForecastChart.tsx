import {
  Area, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card, Skeleton } from "../../components/ui";
import { useForecast } from "./hooks";

/**
 * Predictive fraud analytics — plots recent daily threats and a projected
 * 7-day forecast (least-squares linear trend) with an uncertainty band.
 */
export function ForecastChart() {
  const { data, isLoading } = useForecast();
  const f = data?.data;

  const merged = f
    ? [
        ...f.history.map((h) => ({
          day: h.day.slice(5),
          actual: h.threats,
        })),
        ...f.forecast.map((p) => ({
          day: p.day.slice(5),
          predicted: p.predicted,
          band: [p.lower, p.upper] as [number, number],
        })),
      ]
    : [];

  const trendMeta = {
    rising: { icon: TrendingUp, color: "var(--color-danger)", label: "En hausse" },
    falling: { icon: TrendingDown, color: "var(--color-brand)", label: "En baisse" },
    stable: { icon: Minus, color: "#64748b", label: "Stable" },
  }[f?.trend ?? "stable"];
  const TrendIcon = trendMeta.icon;

  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">
            Prévision des menaces
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Projection sur 7 jours (tendance linéaire)
          </p>
        </div>
        {f && (
          <span
            className="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium"
            style={{ color: trendMeta.color, background: `color-mix(in srgb, ${trendMeta.color} 12%, transparent)` }}
          >
            <TrendIcon className="h-3.5 w-3.5" />
            {trendMeta.label} · {f.slope_per_week > 0 ? "+" : ""}{f.slope_per_week}/sem
          </span>
        )}
      </div>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={merged} margin={{ top: 6, right: 8, bottom: 0, left: -18 }}>
            <XAxis dataKey="day" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
            <Tooltip
              contentStyle={{
                borderRadius: 12, border: "1px solid var(--color-border)",
                fontSize: 12, background: "var(--color-surface)",
              }}
            />
            <Area
              dataKey="band" stroke="none"
              fill="var(--color-brand)" fillOpacity={0.12} isAnimationActive={false}
            />
            <Line
              dataKey="actual" name="Réel" stroke="var(--color-brand)"
              strokeWidth={2} dot={false} isAnimationActive={false}
            />
            <Line
              dataKey="predicted" name="Prévu" stroke="var(--color-danger)"
              strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      )}
      <p className="mt-1 text-xs text-slate-400">
        Ligne pleine : détections réelles · pointillés : projection · zone : incertitude.
      </p>
    </Card>
  );
}
