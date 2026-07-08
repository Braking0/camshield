import { useState } from "react";
import { Link2, Loader2, MessageSquare, ShieldCheck } from "lucide-react";
import { Badge, Button, Card, riskTone } from "../components/ui";
import { api } from "../lib/api";
import type { ScanResult } from "../lib/types";
import { pct } from "../lib/format";
import { TokenContributions } from "../features/dashboard/TokenContributions";

type Mode = "url" | "sms";

export default function ScannerPage() {
  const [mode, setMode] = useState<Mode>("url");
  const [input, setInput] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function scan() {
    if (!input.trim()) return;
    setLoading(true); setError(null); setResult(null);
    try {
      const body = mode === "url" ? { url: input } : { text: input };
      const r = await api.post<ScanResult>(`/scan/${mode}`, body);
      setResult(r.data);
    } catch {
      setError("Couldn't reach the scanner. Make sure the backend and ML service are running.");
    } finally {
      setLoading(false);
    }
  }

  const threat = result?.is_threat;
  const level = result?.risk_level || (threat ? "red" : "green");

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-5">
        <h2 className="font-display text-xl font-semibold tracking-tight">Live scanner</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Check a URL or SMS message against the detection models
        </p>
      </div>

      <Card className="p-5">
        <div className="mb-4 flex rounded-xl border border-slate-200 p-0.5 dark:border-white/10">
          {(["url", "sms"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setResult(null); setError(null); }}
              className={
                "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors " +
                (mode === m
                  ? "bg-brand text-white"
                  : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200")
              }
            >
              {m === "url" ? <Link2 className="h-4 w-4" /> : <MessageSquare className="h-4 w-4" />}
              {m === "url" ? "URL" : "SMS"}
            </button>
          ))}
        </div>

        {mode === "url" ? (
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && scan()}
            placeholder="http://example.com/login"
            className="w-full rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-brand dark:border-white/10"
          />
        ) : (
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={4}
            placeholder="Paste the SMS message here…"
            className="w-full resize-none rounded-xl border border-slate-200 bg-transparent px-4 py-3 text-sm outline-none focus:border-brand dark:border-white/10"
          />
        )}

        <Button onClick={scan} disabled={loading || !input.trim()} className="mt-3 w-full">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
          {loading ? "Scanning…" : "Scan now"}
        </Button>

        {error && (
          <p className="mt-3 rounded-xl bg-danger-soft px-4 py-2.5 text-sm text-danger dark:bg-danger/10">
            {error}
          </p>
        )}
      </Card>

      {result && (
        <Card className="rise mt-4 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span
                className="grid h-11 w-11 place-items-center rounded-xl text-white"
                style={{
                  background: threat ? "var(--color-danger)" : "var(--color-brand)",
                }}
              >
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <p className="font-display text-lg font-semibold tracking-tight">
                  {threat ? "Threat detected" : "Looks safe"}
                </p>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {result.label} · confidence {pct(result.probability)}
                </p>
              </div>
            </div>
            <Badge tone={riskTone(level)}>{level.toUpperCase()}</Badge>
          </div>

          <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700 dark:bg-white/5 dark:text-slate-200">
            {result.explanation}
          </p>

          {mode === "sms" && <TokenContributions text={input} />}
        </Card>
      )}
    </div>
  );
}
