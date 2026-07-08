import { Card, EmptyState, Skeleton } from "../../components/ui";
import { useRegions } from "./hooks";
import { titleCase, nf } from "../../lib/format";

/**
 * Region heatmap. A geographic choropleth needs GeoJSON boundaries; here we use
 * an intensity-ranked list which reads clearly, stays lightweight, and maps
 * directly onto the /analytics/heatmap payload. Swap in a Cameroon GeoJSON later
 * if a literal map is required for the defence.
 */
export function RegionHeatmap() {
  const { data, isLoading } = useRegions();
  const rows = data?.data ?? [];
  const max = Math.max(1, ...rows.map((r) => r.count));

  return (
    <Card className="p-5">
      <h2 className="font-display text-base font-semibold tracking-tight">
        Fraud by region
      </h2>
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        Reported cases across Cameroon
      </p>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No regional reports yet" hint="Reports with a region will appear here." />
      ) : (
        <ul className="space-y-2.5">
          {rows.map((r) => {
            const intensity = r.count / max;
            return (
              <li key={r.region} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-sm text-slate-600 dark:text-slate-300">
                  {titleCase(r.region)}
                </span>
                <div className="relative h-7 flex-1 overflow-hidden rounded-lg bg-slate-100 dark:bg-white/5">
                  <div
                    className="h-full rounded-lg transition-[width] duration-700"
                    style={{
                      width: `${Math.max(intensity * 100, 4)}%`,
                      background: `color-mix(in oklab, var(--color-danger) ${
                        30 + intensity * 55
                      }%, var(--color-brand))`,
                    }}
                  />
                  <span className="tnum absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-600 dark:text-slate-200">
                    {nf.format(r.count)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
