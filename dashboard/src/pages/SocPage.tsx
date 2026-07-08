import { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, CheckCircle2, Clock, Link2, MessageSquare,
  ShieldAlert, XCircle,
} from "lucide-react";
import { Card } from "../components/ui";
import {
  useSummary, useLiveScans, useReports, useReviewReport,
} from "../features/dashboard/hooks";
import type { ScanResult } from "../lib/types";
import { titleCase } from "../lib/format";

/* severity from a scan's probability */
function severity(s: ScanResult): "critical" | "high" | "medium" | "clear" {
  if (!s.is_threat) return "clear";
  if (s.probability >= 0.85) return "critical";
  if (s.probability >= 0.7) return "high";
  return "medium";
}
const SEV = {
  critical: { label: "CRITIQUE", color: "#ef4444", dot: "#ef4444" },
  high: { label: "ÉLEVÉ", color: "#f59e0b", dot: "#f59e0b" },
  medium: { label: "MOYEN", color: "#eab308", dot: "#eab308" },
  clear: { label: "SÛR", color: "#10b981", dot: "#10b981" },
};

function ago(iso: string) {
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h`;
}

export default function SocPage() {
  const summary = useSummary();
  const scans = useLiveScans();
  const pending = useReports("pending");
  const review = useReviewReport();

  const [clock, setClock] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const feed = scans.data ?? [];
  const alerts = feed.filter((s) => s.is_threat);
  const counts = {
    critical: feed.filter((s) => severity(s) === "critical").length,
    high: feed.filter((s) => severity(s) === "high").length,
    medium: feed.filter((s) => severity(s) === "medium").length,
    clear: feed.filter((s) => severity(s) === "clear").length,
  };
  const s = summary.data?.data;
  const rate = s?.threat_rate ?? 0;

  const level =
    rate >= 0.4 || counts.critical >= 3
      ? { label: "CRITIQUE", color: "#ef4444" }
      : rate >= 0.2 || alerts.length >= 3
      ? { label: "ÉLEVÉ", color: "#f59e0b" }
      : { label: "NORMAL", color: "#10b981" };

  const pendingList = pending.data?.data ?? [];

  return (
    <div>
      {/* Ops header */}
      <div
        className="mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border px-5 py-4"
        style={{
          borderColor: `color-mix(in srgb, ${level.color} 40%, transparent)`,
          background: `color-mix(in srgb, ${level.color} 8%, transparent)`,
        }}
      >
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
              style={{ background: level.color }}
            />
            <span className="relative inline-flex h-3 w-3 rounded-full" style={{ background: level.color }} />
          </span>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Niveau de menace</p>
            <p className="font-display text-xl font-bold" style={{ color: level.color }}>
              {level.label}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">Alertes actives</p>
            <p className="font-mono text-xl font-bold tabular-nums">{alerts.length}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-500">File d'attente</p>
            <p className="font-mono text-xl font-bold tabular-nums">{pendingList.length}</p>
          </div>
          <div className="hidden sm:block">
            <p className="text-xs uppercase tracking-wider text-slate-500">Heure système</p>
            <p className="font-mono text-xl font-bold tabular-nums">
              {clock.toLocaleTimeString("fr-FR")}
            </p>
          </div>
        </div>
      </div>

      {/* KPI strip */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={ShieldAlert} label="Menaces totales" value={s?.threats_detected} color="#ef4444" />
        <Kpi icon={Activity} label="Analyses" value={s?.total_scans} color="#10b981" />
        <Kpi icon={AlertTriangle} label="Taux de menace" value={`${Math.round(rate * 100)}%`} color="#f59e0b" />
        <Kpi icon={Clock} label="À examiner" value={pendingList.length} color="#6366f1" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Live alert feed — ops terminal */}
        <div className="lg:col-span-2">
          <div className="overflow-hidden rounded-2xl bg-slate-900 text-slate-100 shadow-lg ring-1 ring-white/10">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                <h2 className="font-mono text-sm font-semibold tracking-wide">
                  FLUX D'ALERTES EN DIRECT
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-400">
                {feed.length} événements · maj 5s
              </span>
            </div>
            <div className="max-h-[520px] overflow-y-auto font-mono text-xs">
              {feed.length === 0 ? (
                <p className="p-6 text-center text-slate-500">En attente d'événements…</p>
              ) : (
                feed.map((e, i) => {
                  const sv = SEV[severity(e)];
                  return (
                    <div
                      key={i}
                      className="flex items-center gap-3 border-b border-white/5 px-4 py-2.5 transition-colors hover:bg-white/5"
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: sv.dot }} />
                      <span className="w-10 shrink-0 text-slate-500">{ago(e.created_at)}</span>
                      <span className="shrink-0 text-slate-400">
                        {e.scan_type === "sms"
                          ? <MessageSquare className="h-3.5 w-3.5" />
                          : <Link2 className="h-3.5 w-3.5" />}
                      </span>
                      <span className="flex-1 truncate text-slate-300">{e.payload}</span>
                      <span
                        className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold"
                        style={{ color: sv.color, background: `${sv.color}22` }}
                      >
                        {sv.label}
                      </span>
                      <span className="w-10 shrink-0 text-right tabular-nums text-slate-400">
                        {Math.round(e.probability * 100)}%
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right column: triage + analyst queue */}
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="mb-3 font-display text-base font-semibold tracking-tight">
              Répartition par gravité
            </h3>
            <div className="space-y-2.5">
              {(["critical", "high", "medium", "clear"] as const).map((k) => {
                const total = feed.length || 1;
                const w = (counts[k] / total) * 100;
                return (
                  <div key={k} className="flex items-center gap-2 text-xs">
                    <span className="w-16 shrink-0" style={{ color: SEV[k].color }}>
                      {SEV[k].label}
                    </span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-white/10">
                      <div className="h-full rounded-full" style={{ width: `${w}%`, background: SEV[k].color }} />
                    </div>
                    <span className="w-6 text-right tabular-nums text-slate-500">{counts[k]}</span>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-semibold tracking-tight">
                File de triage
              </h3>
              <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand">
                {pendingList.length} en attente
              </span>
            </div>
            {pendingList.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">Aucun signalement en attente.</p>
            ) : (
              <div className="space-y-2">
                {pendingList.slice(0, 6).map((r) => (
                  <div key={r.id} className="rounded-xl border border-slate-100 p-3 dark:border-white/10">
                    <div className="mb-2 flex items-start justify-between gap-2">
                      <p className="line-clamp-2 flex-1 text-xs text-slate-600 dark:text-slate-300">
                        {r.content}
                      </p>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium uppercase text-slate-500 dark:bg-white/10">
                        {r.report_type}
                      </span>
                    </div>
                    {r.category && (
                      <p className="mb-2 text-[11px] text-slate-400">{titleCase(r.category)}</p>
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={() => review.mutate({ id: r.id, status: "verified" })}
                        disabled={review.isPending}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-brand/10 py-1.5 text-xs font-medium text-brand transition-colors hover:bg-brand/20 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Vérifier
                      </button>
                      <button
                        onClick={() => review.mutate({ id: r.id, status: "rejected" })}
                        disabled={review.isPending}
                        className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-red-500/10 py-1.5 text-xs font-medium text-red-500 transition-colors hover:bg-red-500/20 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Rejeter
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

function Kpi({
  icon: Icon, label, value, color,
}: {
  icon: typeof Activity; label: string; value: number | string | undefined; color: string;
}) {
  return (
    <Card className="p-4">
      <Icon className="h-5 w-5" style={{ color }} />
      <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{value ?? "—"}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </Card>
  );
}
