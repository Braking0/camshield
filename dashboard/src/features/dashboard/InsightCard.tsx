import { Sparkles, TrendingDown, TrendingUp, TriangleAlert } from "lucide-react";
import { Card, Skeleton } from "../../components/ui";
import { useSummary, useTrends, useCategories, useRegions } from "./hooks";
import { titleCase, nf, pct } from "../../lib/format";

type Tone = "info" | "warn" | "up" | "down";

interface Insight { tone: Tone; text: string }

/**
 * Derives plain-language findings from the analytics data with simple rules —
 * no LLM. Reads as "AI insights" while staying fully explainable, which is the
 * honest framing for a thesis.
 */
function derive(
  summary: ReturnType<typeof useSummary>["data"],
  trends: ReturnType<typeof useTrends>["data"],
  categories: ReturnType<typeof useCategories>["data"],
  regions: ReturnType<typeof useRegions>["data"],
): Insight[] {
  const out: Insight[] = [];
  const s = summary?.data;
  const series = trends?.data.series ?? [];
  const cats = categories?.data ?? [];
  const regs = regions?.data ?? [];

  // 1. Week-over-week threat trend
  if (series.length >= 8) {
    const half = Math.floor(series.length / 2);
    const prev = series.slice(0, half).reduce((a, p) => a + p.threats, 0);
    const recent = series.slice(half).reduce((a, p) => a + p.threats, 0);
    if (prev > 0) {
      const change = (recent - prev) / prev;
      if (Math.abs(change) >= 0.05) {
        out.push({
          tone: change > 0 ? "up" : "down",
          text: `Threats ${change > 0 ? "rose" : "fell"} ${pct(Math.abs(change), 0)} over the period — ${change > 0 ? "worth watching" : "detection pressure is easing"}.`,
        });
      }
    }
  }

  // 2. Elevated threat rate
  if (s && s.threat_rate >= 0.2) {
    out.push({
      tone: "warn",
      text: `${pct(s.threat_rate)} of all scans are flagged as fraud — a high baseline for the current traffic.`,
    });
  }

  // 3. Dominant fraud category
  if (cats.length) {
    const top = cats[0];
    const total = cats.reduce((a, c) => a + c.count, 0);
    out.push({
      tone: "info",
      text: `${titleCase(top.category)} is the leading scam type at ${pct(top.count / total, 0)} of flagged SMS (${nf.format(top.count)} cases).`,
    });
  }

  // 4. Regional hotspot
  if (regs.length) {
    const top = [...regs].sort((a, b) => b.count - a.count)[0];
    out.push({
      tone: "info",
      text: `${titleCase(top.region)} is the top hotspot with ${nf.format(top.count)} reports — consider a targeted awareness alert there.`,
    });
  }

  // 5. Moderation backlog
  if (s && s.pending_reports > 0) {
    out.push({
      tone: s.pending_reports > 50 ? "warn" : "info",
      text: `${nf.format(s.pending_reports)} community reports await analyst review.`,
    });
  }

  return out.slice(0, 4);
}

const toneStyles: Record<Tone, { icon: React.ReactNode; cls: string }> = {
  info: { icon: <Sparkles className="h-4 w-4" />, cls: "text-brand-strong dark:text-emerald-300" },
  warn: { icon: <TriangleAlert className="h-4 w-4" />, cls: "text-amber dark:text-amber-300" },
  up: { icon: <TrendingUp className="h-4 w-4" />, cls: "text-danger dark:text-red-300" },
  down: { icon: <TrendingDown className="h-4 w-4" />, cls: "text-brand-strong dark:text-emerald-300" },
};

export function InsightCard() {
  const summary = useSummary();
  const trends = useTrends(30);
  const categories = useCategories();
  const regions = useRegions();

  const loading = summary.isLoading || trends.isLoading;
  const insights = derive(summary.data, trends.data, categories.data, regions.data);

  return (
    <Card className="relative overflow-hidden p-5">
      {/* ambient accent */}
      <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-brand/10 blur-2xl" />

      <div className="mb-4 flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand text-white">
          <Sparkles className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="font-display text-base font-semibold tracking-tight">AI insights</h2>
          <p className="text-xs text-slate-400">Generated from live detection data</p>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      ) : (
        <ul className="space-y-2.5">
          {insights.map((ins, i) => {
            const t = toneStyles[ins.tone];
            return (
              <li key={i} className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5 dark:bg-white/5">
                <span className={"mt-0.5 shrink-0 " + t.cls}>{t.icon}</span>
                <span className="text-sm text-slate-700 dark:text-slate-200">{ins.text}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
