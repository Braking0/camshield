/** Shapes returned by the CamShield Django API. */

export interface User {
  id: number;
  username: string;
  email: string;
  phone: string;
  role: "user" | "analyst" | "institution" | "admin";
  created_at: string;
}

export interface Summary {
  total_scans: number;
  sms_scans: number;
  url_scans: number;
  threats_detected: number;
  threat_rate: number;
  total_reports: number;
  pending_reports: number;
  verified_reports: number;
}

export interface TrendPoint {
  day: string;
  scans: number;
  threats: number;
}

export interface Trends {
  days: number;
  series: TrendPoint[];
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface RegionCount {
  region: string;
  count: number;
  verified: number;
}

export type ReportStatus = "pending" | "verified" | "rejected";

export interface FraudReport {
  id: number;
  report_type: "sms" | "url" | "phone" | "other";
  content: string;
  category: string;
  region: string;
  status: ReportStatus;
  analyst_notes: string;
  reporter_username: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface ScanResult {
  id: number;
  scan_type: "sms" | "url";
  payload: string;
  is_threat: boolean;
  label: string;
  probability: number;
  risk_level: string;
  category: string;
  explanation: string;
  created_at: string;
}

export type NodeType = "vector" | "category" | "region";

export interface GraphNode {
  id: string;
  label: string;
  type: NodeType;
  weight: number;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface FraudNetwork {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface TokenContribution {
  token: string;
  contribution: number;
  direction: "fraud" | "legit";
}
export interface Explanation {
  probability: number;
  contributions: TokenContribution[];
  model: string;
  method: string;
}

export interface ForecastPoint {
  day: string;
  predicted: number;
  lower: number;
  upper: number;
}
export interface HistoryPoint { day: string; threats: number }
export interface Forecast {
  history: HistoryPoint[];
  forecast: ForecastPoint[];
  trend: "rising" | "falling" | "stable";
  slope_per_week: number;
}

export interface BlocklistEntry {
  value: string;
  indicator_type: "phone" | "domain";
  category: string;
  region: string;
  report_count: number;
  verified: boolean;
  first_seen: string;
  last_seen: string;
}
export interface ThreatIntel {
  total_indicators: number;
  total_reports: number;
  phones: number;
  domains: number;
  top: BlocklistEntry[];
  recent: BlocklistEntry[];
}
