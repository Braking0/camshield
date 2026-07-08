import { useState } from "react";
import { Check, Loader2, X } from "lucide-react";
import {
  Badge, Button, Card, EmptyState, Skeleton, statusTone,
} from "../components/ui";
import { useReports, useReviewReport } from "../features/dashboard/hooks";
import { useAuth, canViewAnalytics } from "../lib/auth";
import type { ReportStatus } from "../lib/types";
import { dateTime, titleCase } from "../lib/format";

const FILTERS: { label: string; value: ReportStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Verified", value: "verified" },
  { label: "Rejected", value: "rejected" },
];

export default function ReportsPage() {
  const { user } = useAuth();
  const isAnalyst = canViewAnalytics(user);
  const [filter, setFilter] = useState<ReportStatus | "all">("all");
  const { data, isLoading } = useReports(filter === "all" ? undefined : filter);
  const review = useReviewReport();
  const rows = data?.data ?? [];

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight">
            Community reports
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {isAnalyst ? "Review and verify submitted fraud reports" : "Your submitted reports"}
          </p>
        </div>
        <div className="flex flex-wrap rounded-xl border border-slate-200 p-0.5 dark:border-white/10">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={
                "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors " +
                (filter === f.value
                  ? "bg-brand text-white"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200")
              }
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title="No reports here" hint="Nothing matches this filter yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200/70 text-left text-xs uppercase tracking-wide text-slate-400 dark:border-white/10">
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Content</th>
                  <th className="px-4 py-3 font-medium">Region</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Submitted</th>
                  {isAnalyst && <th className="px-4 py-3 font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const busy = review.isPending && review.variables?.id === r.id;
                  return (
                    <tr
                      key={r.id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 dark:border-white/5 dark:hover:bg-white/5"
                    >
                      <td className="px-4 py-3">
                        <Badge tone="slate">{r.report_type.toUpperCase()}</Badge>
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        <p className="truncate text-slate-700 dark:text-slate-200" title={r.content}>
                          {r.content}
                        </p>
                        {r.category && (
                          <p className="text-xs text-slate-400">{titleCase(r.category)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                        {r.region ? titleCase(r.region) : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={statusTone(r.status)}>{titleCase(r.status)}</Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-500 dark:text-slate-400">
                        {dateTime(r.created_at)}
                      </td>
                      {isAnalyst && (
                        <td className="px-4 py-3">
                          {r.status === "pending" ? (
                            <div className="flex gap-1.5">
                              <button
                                onClick={() => review.mutate({ id: r.id, status: "verified" })}
                                disabled={busy}
                                className="grid h-8 w-8 place-items-center rounded-lg bg-brand-soft text-brand-strong transition-colors hover:bg-brand hover:text-white disabled:opacity-50 dark:bg-brand/15 dark:text-emerald-300"
                                aria-label="Verify as fraud"
                              >
                                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                              </button>
                              <button
                                onClick={() => review.mutate({ id: r.id, status: "rejected" })}
                                disabled={busy}
                                className="grid h-8 w-8 place-items-center rounded-lg bg-danger-soft text-danger transition-colors hover:bg-danger hover:text-white disabled:opacity-50 dark:bg-danger/15 dark:text-red-300"
                                aria-label="Reject report"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Reviewed</span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {!isAnalyst && (
        <p className="mt-4 text-center text-sm text-slate-400">
          Only analysts can verify reports. Ask an admin to upgrade your role.
        </p>
      )}
    </div>
  );
}
