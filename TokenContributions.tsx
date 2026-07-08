import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { api } from "../../lib/api";
import type { Explanation } from "../../lib/types";

/**
 * Explainable AI panel — shows which tokens drove the SMS verdict. For the
 * linear TF-IDF model, each bar is the token's exact contribution
 * (tfidf * coefficient): red pushes toward fraud, green toward legit.
 */
export function TokenContributions({ text }: { text: string }) {
  const [exp, setExp] = useState<Explanation | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true); setFailed(false); setExp(null);
    api
      .post<Explanation>("/scan/explain", { text })
      .then((r) => alive && setExp(r.data))
      .catch(() => alive && setFailed(true))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
  }, [text]);

  if (loading) {
    return <div className="mt-4 h-24 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />;
  }
  if (failed || !exp || exp.contributions.length === 0) return null;

  const max = Math.max(...exp.contributions.map((c) => Math.abs(c.contribution)), 0.001);

  return (
    <div className="mt-4 rounded-xl border border-slate-100 p-4 dark:border-white/10">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-brand" />
        <h3 className="text-sm font-semibold">Pourquoi ce verdict&nbsp;?</h3>
        <span className="ml-auto text-xs text-slate-400">contribution par mot</span>
      </div>

      <div className="space-y-1.5">
        {exp.contributions.map((c) => {
          const w = (Math.abs(c.contribution) / max) * 100;
          const fraud = c.direction === "fraud";
          return (
            <div key={c.token} className="flex items-center gap-2 text-xs">
              <span className="w-24 shrink-0 truncate text-right font-mono text-slate-600 dark:text-slate-300">
                {c.token}
              </span>
              <div className="relative h-4 flex-1">
                <div
                  className="absolute top-0 h-4 rounded"
                  style={{
                    width: `${w}%`,
                    left: fraud ? "50%" : undefined,
                    right: fraud ? undefined : "50%",
                    background: fraud ? "var(--color-danger)" : "var(--color-brand)",
                    opacity: 0.85,
                  }}
                />
                <div className="absolute left-1/2 top-0 h-4 w-px bg-slate-300 dark:bg-white/20" />
              </div>
              <span
                className="w-12 shrink-0 tabular-nums"
                style={{ color: fraud ? "var(--color-danger)" : "var(--color-brand)" }}
              >
                {c.contribution > 0 ? "+" : ""}{c.contribution.toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
        <span>← vers légitime</span>
        <span className="font-mono">{exp.method}</span>
        <span>vers fraude →</span>
      </div>
    </div>
  );
}
