import {
  Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { Card, EmptyState, Skeleton } from "../../components/ui";
import { useCategories } from "./hooks";
import { titleCase } from "../../lib/format";

const COLORS = [
  "#059669", "#0d9488", "#0891b2", "#6366f1", "#8b5cf6", "#a855f7",
];

export function CategoryChart() {
  const { data, isLoading } = useCategories();
  const rows = (data?.data ?? []).map((c) => ({
    ...c, name: titleCase(c.category),
  }));

  return (
    <Card className="p-5">
      <h2 className="font-display text-base font-semibold tracking-tight">
        Fraud categories
      </h2>
      <p className="mb-4 text-sm text-slate-500 dark:text-slate-400">
        Detected SMS fraud by type
      </p>

      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : rows.length === 0 ? (
        <EmptyState title="No categorised fraud yet" hint="Categories appear as SMS scans flag fraud." />
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows} layout="vertical"
              margin={{ top: 0, right: 12, bottom: 0, left: 8 }}
            >
              <XAxis type="number" hide />
              <YAxis
                type="category" dataKey="name" width={104}
                tick={{ fontSize: 12 }} stroke="currentColor"
                className="text-slate-500 dark:text-slate-300"
                tickLine={false} axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(148,163,184,0.1)" }}
                contentStyle={{
                  borderRadius: 12, border: "1px solid rgba(148,163,184,0.25)",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={18}>
                {rows.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
