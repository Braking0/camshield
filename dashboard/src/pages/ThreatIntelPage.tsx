import { Globe, Phone, ShieldAlert, Users } from "lucide-react";
import { Card, Badge, Skeleton } from "../components/ui";
import { titleCase } from "../lib/format";
import { useThreatIntel } from "../features/dashboard/hooks";
import type { BlocklistEntry } from "../lib/types";

/**
 * Crowd-sourced threat intelligence. Every analyst-verified report feeds a
 * shared blocklist; clients query it so one person's report protects everyone.
 */
export default function ThreatIntelPage() {
  const { data, isLoading } = useThreatIntel();
  const intel = data?.data;

  const stats = [
    { icon: ShieldAlert, label: "Indicateurs bloqués", value: intel?.total_indicators, color: "var(--color-danger)" },
    { icon: Users, label: "Signalements communautaires", value: intel?.total_reports, color: "var(--color-brand)" },
    { icon: Phone, label: "Numéros", value: intel?.phones, color: "#6366f1" },
    { icon: Globe, label: "Domaines", value: intel?.domains, color: "#0891b2" },
  ];

  return (
    <div>
      <div className="mb-5">
        <h2 className="font-display text-xl font-semibold tracking-tight">
          Renseignement communautaire
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Liste noire vérifiée — chaque signalement protège toute la communauté
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4">
            <s.icon className="h-5 w-5" style={{ color: s.color }} />
            <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
              {isLoading ? "—" : s.value ?? 0}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{s.label}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <BlocklistCard
          title="Les plus signalés"
          hint="Numéros et liens frauduleux les plus rapportés"
          rows={intel?.top}
          loading={isLoading}
        />
        <BlocklistCard
          title="Ajouts récents"
          hint="Menaces vérifiées dernièrement"
          rows={intel?.recent}
          loading={isLoading}
        />
      </div>
    </div>
  );
}

function BlocklistCard({
  title, hint, rows, loading,
}: {
  title: string; hint: string; rows?: BlocklistEntry[]; loading: boolean;
}) {
  return (
    <Card className="p-5">
      <h3 className="font-display text-base font-semibold tracking-tight">{title}</h3>
      <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">{hint}</p>
      {loading ? (
        <Skeleton className="h-52 w-full" />
      ) : (
        <div className="space-y-2">
          {(rows ?? []).map((e) => (
            <div
              key={e.value}
              className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2 dark:border-white/10"
            >
              <span
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                style={{
                  background: e.indicator_type === "phone"
                    ? "color-mix(in srgb, #6366f1 14%, transparent)"
                    : "color-mix(in srgb, #0891b2 14%, transparent)",
                }}
              >
                {e.indicator_type === "phone"
                  ? <Phone className="h-4 w-4" style={{ color: "#6366f1" }} />
                  : <Globe className="h-4 w-4" style={{ color: "#0891b2" }} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-mono text-sm">{e.value}</p>
                {e.category && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {titleCase(e.category)}{e.region ? ` · ${titleCase(e.region)}` : ""}
                  </p>
                )}
              </div>
              <Badge tone="red">{e.report_count}×</Badge>
            </div>
          ))}
          {(rows ?? []).length === 0 && (
            <p className="py-8 text-center text-sm text-slate-400">
              Aucun indicateur pour l'instant.
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
