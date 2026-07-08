import { useMemo, useState } from "react";
import { Card, Skeleton } from "../../components/ui";
import { useRegions } from "./hooks";
import { titleCase, nf } from "../../lib/format";
import geo from "./cameroonRegions.json";

/**
 * Choropleth of Cameroon's 10 regions, shaded by reported fraud volume.
 * Geometry is real Natural Earth admin-1 data (simplified). We project
 * lon/lat to the SVG viewBox with a simple equirectangular mapping — accurate
 * enough at country scale and dependency-free.
 */

const W = 420;
const H = 460;
const PAD = 12;

type Feature = (typeof geo)["features"][number];

// Compute projection bounds once from the geometry.
function bounds() {
  let minLon = 180, maxLon = -180, minLat = 90, maxLat = -90;
  const visit = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      const [lon, lat] = c as number[];
      minLon = Math.min(minLon, lon); maxLon = Math.max(maxLon, lon);
      minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
    } else if (Array.isArray(c)) {
      c.forEach(visit);
    }
  };
  geo.features.forEach((f) => visit(f.geometry.coordinates));
  return { minLon, maxLon, minLat, maxLat };
}

const B = bounds();
const spanLon = B.maxLon - B.minLon;
const spanLat = B.maxLat - B.minLat;
// Preserve aspect ratio (latitude correction for Cameroon ~6°N)
const scale = Math.min(
  (W - PAD * 2) / spanLon,
  (H - PAD * 2) / spanLat,
);
const offX = (W - spanLon * scale) / 2;
const offY = (H - spanLat * scale) / 2;

function project([lon, lat]: number[]): [number, number] {
  return [
    offX + (lon - B.minLon) * scale,
    // flip Y: latitude increases upward
    offY + (B.maxLat - lat) * scale,
  ];
}

function ringToPath(ring: number[][]): string {
  return ring
    .map((pt, i) => {
      const [x, y] = project(pt);
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ") + "Z";
}

function featurePath(f: Feature): string {
  const g = f.geometry;
  if (g.type === "Polygon") {
    return (g.coordinates as number[][][]).map(ringToPath).join(" ");
  }
  // MultiPolygon
  return (g.coordinates as number[][][][])
    .map((poly) => poly.map(ringToPath).join(" "))
    .join(" ");
}

export function CameroonMap() {
  const { data, isLoading } = useRegions();
  const [hover, setHover] = useState<string | null>(null);

  const counts = useMemo(() => {
    const m = new Map<string, { count: number; verified: number }>();
    (data?.data ?? []).forEach((r) => m.set(r.region, r));
    return m;
  }, [data]);

  const max = Math.max(1, ...(data?.data ?? []).map((r) => r.count));

  const paths = useMemo(
    () => geo.features.map((f) => ({
      region: f.properties.region,
      name: f.properties.name_fr,
      d: featurePath(f),
    })),
    [],
  );

  const ranked = [...(data?.data ?? [])].sort((a, b) => b.count - a.count);
  const active = hover ? counts.get(hover) : null;

  function fill(region: string): string {
    const c = counts.get(region)?.count ?? 0;
    if (c === 0) return "var(--color-brand-soft)";
    const t = c / max; // 0..1
    return `color-mix(in oklab, var(--color-danger) ${25 + t * 60}%, var(--color-brand))`;
  }

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">
            Fraud map · Cameroon
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Reported cases by region
          </p>
        </div>
        {active && hover && (
          <div className="rounded-xl bg-slate-900/90 px-3 py-1.5 text-right text-xs text-white dark:bg-white/10">
            <div className="font-medium">{titleCase(hover)}</div>
            <div className="tnum text-slate-300">{nf.format(active.count)} reports</div>
          </div>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_180px]">
        <div className="relative">
          {isLoading ? (
            <Skeleton className="h-[380px] w-full" />
          ) : (
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full"
              role="img"
              aria-label="Choropleth map of fraud reports across Cameroon regions"
            >
              {paths.map((p) => (
                <path
                  key={p.region}
                  d={p.d}
                  fill={fill(p.region)}
                  stroke="var(--color-paper)"
                  strokeWidth={hover === p.region ? 2 : 0.8}
                  className="cursor-pointer transition-[fill,stroke-width] duration-200 dark:stroke-ink-2"
                  style={{ opacity: hover && hover !== p.region ? 0.55 : 1 }}
                  onMouseEnter={() => setHover(p.region)}
                  onMouseLeave={() => setHover(null)}
                >
                  <title>{`${titleCase(p.region)}: ${nf.format(counts.get(p.region)?.count ?? 0)} reports`}</title>
                </path>
              ))}
            </svg>
          )}
        </div>

        {/* Ranked side list doubles as the legend */}
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
            Top regions
          </p>
          <ul className="space-y-1.5">
            {ranked.slice(0, 8).map((r) => (
              <li
                key={r.region}
                onMouseEnter={() => setHover(r.region)}
                onMouseLeave={() => setHover(null)}
                className={
                  "flex items-center justify-between rounded-lg px-2 py-1 text-sm transition-colors " +
                  (hover === r.region ? "bg-slate-100 dark:bg-white/10" : "")
                }
              >
                <span className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ background: fill(r.region) }}
                  />
                  <span className="text-slate-600 dark:text-slate-300">
                    {titleCase(r.region)}
                  </span>
                </span>
                <span className="tnum text-slate-500 dark:text-slate-400">
                  {nf.format(r.count)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
