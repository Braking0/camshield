import { useState } from "react";
import {
  Activity, Download, FileWarning, Loader2, Radar, ShieldAlert,
  ShieldCheck, TriangleAlert,
} from "lucide-react";
import { StatCard } from "../components/StatCard";
import { Button, Card } from "../components/ui";
import { useAuth } from "../lib/auth";
import {
  useSummary, useTrends, useCategories, useRegions,
} from "../features/dashboard/hooks";
import { TrendsChart } from "../features/dashboard/TrendsChart";
import { CategoryChart } from "../features/dashboard/CategoryChart";
import { CameroonMap } from "../features/dashboard/CameroonMap";
import { ActorNetwork } from "../features/dashboard/ActorNetwork";
import { ForecastChart } from "../features/dashboard/ForecastChart";
import { ThreatFeed } from "../features/dashboard/ThreatFeed";
import { InsightCard } from "../features/dashboard/InsightCard";
import { pct, nf } from "../lib/format";

function OfflineBanner() {
  return (
    <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber/30 bg-amber-soft/60 px-4 py-2.5 text-sm text-amber dark:bg-amber/10">
      <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden />
      Showing demo data &mdash; the API isn&apos;t reachable. Start the backend to see live figures.
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const summary = useSummary();
  const trends = useTrends(30);
  const categories = useCategories();
  const regions = useRegions();
  const [exporting, setExporting] = useState(false);

  const s = summary.data?.data;
  const isMock = summary.data?.isMock;
  const spark = (trends.data?.data.series ?? []).map((p) => ({ v: p.scans }));
  const threatSpark = (trends.data?.data.series ?? []).map((p) => ({ v: p.threats }));

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const today = new Date().toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long",
  });

  async function exportPdf() {
    if (!s) return;
    setExporting(true);
    try {
      // Lazy-load jsPDF only when needed — keeps the initial bundle lean.
      const { generateReport } = await import("../lib/pdf");
      generateReport({
        summary: s,
        categories: categories.data?.data ?? [],
        regions: regions.data?.data ?? [],
        trends: trends.data?.data.series ?? [],
      });
    } finally {
      setExporting(false);
    }
  }

  return (
    <div>
      {isMock && <OfflineBanner />}

      <div className="rise mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{today}</p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            {greeting}, {user?.username ?? "analyst"}.
          </h2>
          <p className="mt-1 max-w-2xl text-slate-500 dark:text-slate-400">
            {s ? (
              <>
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {nf.format(s.threats_detected)}
                </span>{" "}
                threats caught across {nf.format(s.total_scans)} scans, with{" "}
                <span className="font-medium text-amber">{nf.format(s.pending_reports)}</span>{" "}
                reports awaiting review.
              </>
            ) : "Loading the latest fraud intelligence\u2026"}
          </p>
        </div>
        <Button variant="ghost" onClick={exportPdf} disabled={!s || exporting}>
          {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
          Export report
        </Button>
      </div>

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rise rise-1">
          <StatCard label="Total scans" value={s?.total_scans ?? 0}
            icon={<Radar className="h-5 w-5" />} delta={0.12} spark={spark} />
        </div>
        <div className="rise rise-2">
          <StatCard label="Threats detected" value={s?.threats_detected ?? 0}
            icon={<ShieldAlert className="h-5 w-5" />} delta={0.08}
            increaseIsGood={false} spark={threatSpark} />
        </div>
        <div className="rise rise-3">
          <StatCard label="Threat rate" value={Math.round((s?.threat_rate ?? 0) * 1000)}
            render={(v) => pct(v / 1000)} icon={<Activity className="h-5 w-5" />} />
        </div>
        <div className="rise rise-4">
          <StatCard label="Pending reports" value={s?.pending_reports ?? 0}
            icon={<FileWarning className="h-5 w-5" />} />
        </div>
      </div>

      <div className="mb-4">
        <InsightCard />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2"><TrendsChart /></div>
        <div><ThreatFeed /></div>
      </div>

      <div className="mt-4">
        <CameroonMap />
      </div>

      <div className="mt-4">
        <ForecastChart />
      </div>

      <div className="mt-4">
        <ActorNetwork />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <CategoryChart />
        <VerifiedSplit
          verified={s?.verified_reports ?? 0}
          pending={s?.pending_reports ?? 0}
          total={s?.total_reports ?? 0}
        />
      </div>
    </div>
  );
}

function VerifiedSplit({
  verified, pending, total,
}: { verified: number; pending: number; total: number }) {
  const rejected = Math.max(total - verified - pending, 0);
  const seg = [
    { label: "Verified", value: verified, tone: "var(--color-brand)" },
    { label: "Pending", value: pending, tone: "var(--color-amber)" },
    { label: "Rejected", value: rejected, tone: "var(--color-danger)" },
  ];
  const sum = Math.max(total, 1);

  return (
    <Card className="p-5">
      <h2 className="font-display text-base font-semibold tracking-tight">
        Report moderation
      </h2>
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        Community submissions by state
      </p>

      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
        {seg.map((x) => (
          <div key={x.label} style={{ width: `${(x.value / sum) * 100}%`, background: x.tone }} />
        ))}
      </div>

      <ul className="mt-5 space-y-3">
        {seg.map((x) => (
          <li key={x.label} className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: x.tone }} />
              {x.label}
            </span>
            <span className="tnum font-medium">{nf.format(x.value)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5 flex items-center gap-2 rounded-xl bg-brand-soft/60 px-3 py-2 text-sm text-brand-strong dark:bg-brand/10 dark:text-emerald-300">
        <ShieldCheck className="h-4 w-4" aria-hidden />
        {total > 0 ? pct(verified / sum, 0) : "0%"} of reports verified as fraud
      </div>
    </Card>
  );
}
