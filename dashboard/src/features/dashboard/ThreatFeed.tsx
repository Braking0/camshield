import { useQuery } from "@tanstack/react-query";
import { Link2, MessageSquare, ShieldAlert, ShieldCheck } from "lucide-react";
import { Card, Badge, EmptyState, Skeleton, riskTone } from "../../components/ui";
import { api } from "../../lib/api";
import type { ScanResult } from "../../lib/types";
import { mockFeed } from "./mockData";

/** "N seconds/minutes ago" from an ISO timestamp. */
function ago(iso: string): string {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

function useLiveScans() {
  return useQuery({
    queryKey: ["scan-history"],
    queryFn: async () => {
      try {
        const r = await api.get<ScanResult[]>("/scan/history");
        return r.data.slice(0, 8);
      } catch {
        return mockFeed();          // demo fallback, refreshes every poll
      }
    },
    refetchInterval: 5000,          // poll → the "live" effect
  });
}

export function ThreatFeed() {
  const { data, isLoading } = useLiveScans();
  const rows = data ?? [];

  return (
    <Card className="flex h-full flex-col p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">
            Live activity
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Latest scans</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-medium text-brand-strong dark:text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
          </span>
          Live
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
        </div>
      ) : rows.length === 0 ? (
        <EmptyState title="No scans yet" hint="Activity appears as scans come in." />
      ) : (
        <ul className="flex-1 space-y-1.5 overflow-hidden">
          {rows.map((r, i) => (
            <li
              key={r.id}
              className="rise flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-slate-50 dark:hover:bg-white/5"
              style={{ animationDelay: `${i * 0.03}s` }}
            >
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                style={{
                  background: r.is_threat ? "var(--color-danger-soft)" : "var(--color-brand-soft)",
                  color: r.is_threat ? "var(--color-danger)" : "var(--color-brand-strong)",
                }}
              >
                {r.is_threat ? <ShieldAlert className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-sm text-slate-700 dark:text-slate-200">
                  {r.scan_type === "url"
                    ? <Link2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    : <MessageSquare className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                  <span className="truncate" title={r.payload}>{r.payload}</span>
                </p>
                <p className="text-xs text-slate-400">{ago(r.created_at)}</p>
              </div>
              {r.scan_type === "url" && r.risk_level ? (
                <Badge tone={riskTone(r.risk_level)}>{r.risk_level}</Badge>
              ) : (
                <Badge tone={r.is_threat ? "red" : "green"}>{r.label}</Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
