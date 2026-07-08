/**
 * Demo data used when the backend isn't reachable, so the dashboard is always
 * presentable (e.g. during a jury demo before you start Docker). Real API data
 * always takes precedence — this is only a fallback.
 */
import type {
  Summary, Trends, CategoryCount, RegionCount, FraudReport,
} from "../../lib/types";

export const mockSummary: Summary = {
  total_scans: 18452, sms_scans: 11230, url_scans: 7222,
  threats_detected: 4127, threat_rate: 0.2237,
  total_reports: 638, pending_reports: 74, verified_reports: 412,
};

export const mockTrends: Trends = {
  days: 30,
  series: Array.from({ length: 30 }, (_, i) => {
    const base = 380 + Math.round(120 * Math.sin(i / 3));
    const scans = base + Math.round(Math.random() * 90);
    return {
      day: new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10),
      scans,
      threats: Math.round(scans * (0.18 + Math.random() * 0.08)),
    };
  }),
};

export const mockCategories: CategoryCount[] = [
  { category: "fake_promo", count: 1284 },
  { category: "account_block", count: 962 },
  { category: "transfer_error", count: 833 },
  { category: "fake_agent", count: 517 },
  { category: "fake_otp", count: 421 },
  { category: "generic_fraud", count: 110 },
];

export const mockRegions: RegionCount[] = [
  { region: "littoral", count: 214, verified: 150 },
  { region: "centre", count: 188, verified: 121 },
  { region: "west", count: 96, verified: 60 },
  { region: "northwest", count: 71, verified: 44 },
  { region: "southwest", count: 63, verified: 38 },
  { region: "far_north", count: 44, verified: 20 },
  { region: "north", count: 31, verified: 15 },
  { region: "adamawa", count: 18, verified: 9 },
  { region: "east", count: 14, verified: 6 },
  { region: "south", count: 9, verified: 4 },
];

const now = Date.now();
export const mockReports: FraudReport[] = [
  { id: 1, report_type: "sms", content: "MTN MoMo: Felicitations! Vous avez gagne 100000 FCFA. Cliquez http://mtn-cadeau.tk", category: "fake_promo", region: "centre", status: "pending", analyst_notes: "", reporter_username: "achu", reviewed_at: null, created_at: new Date(now - 36e5).toISOString() },
  { id: 2, report_type: "url", content: "http://orange-money-verify.xyz/login", category: "account_block", region: "littoral", status: "pending", analyst_notes: "", reporter_username: "bih", reviewed_at: null, created_at: new Date(now - 72e5).toISOString() },
  { id: 3, report_type: "sms", content: "J'ai envoye 20000 par erreur, renvoie stp au 6...", category: "transfer_error", region: "west", status: "verified", analyst_notes: "Known template", reporter_username: "kamga", reviewed_at: new Date(now - 9e6).toISOString(), created_at: new Date(now - 12e6).toISOString() },
  { id: 4, report_type: "phone", content: "+237 6XX XXX XXX repeated OTP calls", category: "fake_agent", region: "northwest", status: "pending", analyst_notes: "", reporter_username: "suh", reviewed_at: null, created_at: new Date(now - 15e6).toISOString() },
  { id: 5, report_type: "url", content: "http://afriland-secure.online/account", category: "account_block", region: "centre", status: "rejected", analyst_notes: "Legitimate campaign URL", reporter_username: "ateba", reviewed_at: new Date(now - 20e6).toISOString(), created_at: new Date(now - 22e6).toISOString() },
];

/* ---- Live feed demo data (rotates so the feed looks alive offline) ---- */
import type { ScanResult } from "../../lib/types";

const FEED_URLS = [
  "http://mtn-momo.verify-cm.tk/login",
  "http://orange-promo-gain.xyz/claim",
  "https://www.afrilandfirstbank.com/login",
  "http://momo-secure-account.online/pin",
  "http://ecobank-cm.verify.top/account",
];
const FEED_SMS = [
  "Felicitations! Vous avez gagne 100000 FCFA, cliquez le lien",
  "Votre compte MoMo sera bloque, envoyez votre PIN",
  "Salut, on se retrouve a 14h?",
  "J'ai envoye 25000 par erreur, renvoie stp",
  "MTN: votre code OTP est 4821, donnez-le a l'agent",
];

export function mockFeed(): ScanResult[] {
  const now = Date.now();
  return Array.from({ length: 8 }, (_, i) => {
    const isUrl = Math.random() > 0.5;
    const threat = Math.random() > 0.35;
    const prob = threat ? 0.7 + Math.random() * 0.29 : Math.random() * 0.3;
    const level = prob >= 0.7 ? "red" : prob >= 0.35 ? "amber" : "green";
    return {
      id: now - i * 1000 - Math.floor(Math.random() * 500),
      scan_type: isUrl ? "url" : "sms",
      payload: isUrl
        ? FEED_URLS[Math.floor(Math.random() * FEED_URLS.length)]
        : FEED_SMS[Math.floor(Math.random() * FEED_SMS.length)],
      is_threat: threat,
      label: threat ? (isUrl ? "phishing" : "fraud") : "legit",
      probability: Number(prob.toFixed(2)),
      risk_level: isUrl ? level : "",
      category: "",
      explanation: "",
      created_at: new Date(now - i * 42000).toISOString(),
    };
  });
}

/* ---- Actor network demo data (offline fallback) ---- */
import type { FraudNetwork } from "../../lib/types";

export const mockNetwork: FraudNetwork = {
  nodes: [
    { id: "cat:fake_promo", label: "Fake Promo", type: "category", weight: 9 },
    { id: "cat:account_block", label: "Account Block", type: "category", weight: 6 },
    { id: "cat:fake_agent", label: "Fake Agent", type: "category", weight: 4 },
    { id: "reg:littoral", label: "Littoral", type: "region", weight: 8 },
    { id: "reg:centre", label: "Centre", type: "region", weight: 7 },
    { id: "reg:west", label: "West", type: "region", weight: 3 },
    { id: "tel:6771", label: "6771•••23", type: "vector", weight: 3 },
    { id: "tel:6982", label: "6982•••10", type: "vector", weight: 2 },
    { id: "tel:6551", label: "6551•••88", type: "vector", weight: 2 },
    { id: "url:mtn-cadeau.tk", label: "mtn-cadeau.tk", type: "vector", weight: 3 },
    { id: "url:orange-verify.xyz", label: "orange-verify.xyz", type: "vector", weight: 2 },
    { id: "url:momo-secure.online", label: "momo-secure.online", type: "vector", weight: 2 },
    { id: "tel:6700", label: "6700•••45", type: "vector", weight: 1 },
  ],
  edges: [
    { source: "tel:6771", target: "cat:fake_promo" },
    { source: "tel:6771", target: "reg:littoral" },
    { source: "url:mtn-cadeau.tk", target: "cat:fake_promo" },
    { source: "url:mtn-cadeau.tk", target: "reg:littoral" },
    { source: "url:mtn-cadeau.tk", target: "reg:centre" },
    { source: "tel:6982", target: "cat:fake_promo" },
    { source: "tel:6982", target: "reg:centre" },
    { source: "url:orange-verify.xyz", target: "cat:account_block" },
    { source: "url:orange-verify.xyz", target: "reg:littoral" },
    { source: "tel:6551", target: "cat:account_block" },
    { source: "tel:6551", target: "reg:centre" },
    { source: "url:momo-secure.online", target: "cat:account_block" },
    { source: "url:momo-secure.online", target: "reg:west" },
    { source: "tel:6700", target: "cat:fake_agent" },
    { source: "tel:6700", target: "reg:west" },
    { source: "tel:6771", target: "cat:fake_agent" },
  ],
};

import type { Forecast } from "../../lib/types";
export const mockForecast: Forecast = (() => {
  const today = new Date();
  const history = Array.from({ length: 21 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - (20 - i));
    const base = 4 + i * 0.3 + Math.sin(i / 2) * 2;
    return { day: d.toISOString().slice(0, 10), threats: Math.max(0, Math.round(base)) };
  });
  const forecast = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() + (i + 1));
    const p = 10 + (i + 1) * 0.3;
    return { day: d.toISOString().slice(0, 10), predicted: Math.round(p * 10) / 10,
             lower: Math.round((p - 2.5) * 10) / 10, upper: Math.round((p + 2.5) * 10) / 10 };
  });
  return { history, forecast, trend: "rising", slope_per_week: 2.1 };
})();

import type { ThreatIntel } from "../../lib/types";
const _now = new Date().toISOString();
export const mockThreatIntel: ThreatIntel = {
  total_indicators: 47, total_reports: 132, phones: 29, domains: 18,
  top: [
    { value: "mtn-cadeau.tk", indicator_type: "domain", category: "fake_promo", region: "littoral", report_count: 14, verified: true, first_seen: _now, last_seen: _now },
    { value: "677123456", indicator_type: "phone", category: "fake_agent", region: "centre", report_count: 11, verified: true, first_seen: _now, last_seen: _now },
    { value: "orange-verify.xyz", indicator_type: "domain", category: "account_block", region: "littoral", report_count: 9, verified: true, first_seen: _now, last_seen: _now },
    { value: "699887766", indicator_type: "phone", category: "fake_promo", region: "west", report_count: 7, verified: true, first_seen: _now, last_seen: _now },
    { value: "momo-secure.online", indicator_type: "domain", category: "account_block", region: "centre", report_count: 6, verified: true, first_seen: _now, last_seen: _now },
  ],
  recent: [
    { value: "654001122", indicator_type: "phone", category: "transfer_error", region: "south", report_count: 2, verified: true, first_seen: _now, last_seen: _now },
    { value: "cm-lottery.top", indicator_type: "domain", category: "fake_promo", region: "far_north", report_count: 3, verified: true, first_seen: _now, last_seen: _now },
    { value: "691223344", indicator_type: "phone", category: "fake_otp", region: "centre", report_count: 1, verified: true, first_seen: _now, last_seen: _now },
  ],
};
