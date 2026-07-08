import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type {
  Summary, Trends, CategoryCount, RegionCount, FraudReport, ReportStatus,
} from "../../lib/types";
import {
  mockSummary, mockTrends, mockCategories, mockRegions, mockReports,
} from "./mockData";

/**
 * Each hook falls back to demo data if the request fails, and reports whether
 * the data is live via the `isMock` flag so the UI can show a banner. This
 * keeps the dashboard demoable even when the backend is offline.
 */

async function withFallback<T>(p: Promise<{ data: T }>, fallback: T) {
  try {
    return { data: (await p).data, isMock: false };
  } catch {
    return { data: fallback, isMock: true };
  }
}

export function useSummary() {
  return useQuery({
    queryKey: ["summary"],
    queryFn: () => withFallback(api.get<Summary>("/analytics/summary"), mockSummary),
    refetchInterval: 30_000,
  });
}

export function useTrends(days = 30) {
  return useQuery({
    queryKey: ["trends", days],
    queryFn: () =>
      withFallback(api.get<Trends>(`/analytics/trends?days=${days}`), mockTrends),
  });
}

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () =>
      withFallback(
        api.get<{ categories: CategoryCount[] }>("/analytics/categories")
          .then((r) => ({ data: r.data.categories })),
        mockCategories,
      ),
  });
}

export function useRegions() {
  return useQuery({
    queryKey: ["regions"],
    queryFn: () =>
      withFallback(
        api.get<{ regions: RegionCount[] }>("/analytics/heatmap")
          .then((r) => ({ data: r.data.regions })),
        mockRegions,
      ),
  });
}

export function useReports(status?: ReportStatus) {
  const qs = status ? `?status=${status}` : "";
  return useQuery({
    queryKey: ["reports", status ?? "all"],
    queryFn: () =>
      withFallback(api.get<FraudReport[]>(`/reports${qs}`), mockReports),
  });
}

export function useReviewReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, notes }: {
      id: number; status: ReportStatus; notes?: string;
    }) =>
      api.patch(`/reports/${id}/review`, { status, analyst_notes: notes ?? "" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reports"] });
      qc.invalidateQueries({ queryKey: ["summary"] });
    },
  });
}

import type { FraudNetwork } from "../../lib/types";
import { mockNetwork } from "./mockData";

export function useNetwork() {
  return useQuery({
    queryKey: ["network"],
    queryFn: () =>
      withFallback(api.get<FraudNetwork>("/analytics/network"), mockNetwork),
  });
}

import type { Forecast } from "../../lib/types";
import { mockForecast } from "./mockData";

export function useForecast(days = 21, horizon = 7) {
  return useQuery({
    queryKey: ["forecast", days, horizon],
    queryFn: () =>
      withFallback(
        api.get<Forecast>(`/analytics/forecast?days=${days}&horizon=${horizon}`),
        mockForecast,
      ),
  });
}

import type { ThreatIntel } from "../../lib/types";
import { mockThreatIntel } from "./mockData";

export function useThreatIntel() {
  return useQuery({
    queryKey: ["threat-intel"],
    queryFn: () =>
      withFallback(api.get<ThreatIntel>("/threat/intel"), mockThreatIntel),
  });
}

import type { ScanResult } from "../../lib/types";
import { mockFeed } from "./mockData";

/** Polls recent scans for the live SOC alert feed. */
export function useLiveScans(limit = 14) {
  return useQuery({
    queryKey: ["soc-scans"],
    queryFn: async () => {
      try {
        const r = await api.get<ScanResult[]>("/scan/history");
        return r.data.slice(0, limit);
      } catch {
        return mockFeed();
      }
    },
    refetchInterval: 5000,
  });
}
