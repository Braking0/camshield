import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  Summary, CategoryCount, RegionCount, TrendPoint,
} from "./types";
import { titleCase } from "./format";

/**
 * Generates a branded PDF fraud-intelligence report — the "report generation
 * for ANTIC" deliverable from the proposal. Draws everything with jsPDF
 * primitives (no chart screenshotting) so output is crisp and reliable.
 */

const BRAND: [number, number, number] = [5, 150, 105];   // emerald
const DANGER: [number, number, number] = [220, 38, 38];
const INK: [number, number, number] = [15, 23, 42];
const MUTE: [number, number, number] = [100, 116, 139];

export function generateReport(data: {
  summary: Summary;
  categories: CategoryCount[];
  regions: RegionCount[];
  trends: TrendPoint[];
}) {
  const { summary, categories, regions, trends } = data;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 40;

  /* ---- Header band ---- */
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, W, 78, "F");
  // shield mark
  doc.setFillColor(255, 255, 255);
  doc.circle(M + 14, 39, 15, "F");
  doc.setTextColor(...BRAND);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("CS", M + 14, 44, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.text("CamShield", M + 40, 34);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Fraud Intelligence Report", M + 40, 52);

  const dateStr = new Date().toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  });
  doc.setFontSize(9);
  doc.text(dateStr, W - M, 40, { align: "right" });
  doc.text("Confidential", W - M, 54, { align: "right" });

  let y = 110;

  /* ---- Summary stat boxes ---- */
  doc.setTextColor(...INK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Overview", M, y);
  y += 14;

  const stats: [string, string][] = [
    ["Total scans", summary.total_scans.toLocaleString()],
    ["Threats detected", summary.threats_detected.toLocaleString()],
    ["Threat rate", `${(summary.threat_rate * 100).toFixed(1)}%`],
    ["Reports verified", summary.verified_reports.toLocaleString()],
  ];
  const boxW = (W - M * 2 - 3 * 10) / 4;
  stats.forEach(([label, value], i) => {
    const x = M + i * (boxW + 10);
    doc.setFillColor(245, 247, 250);
    doc.roundedRect(x, y, boxW, 54, 6, 6, "F");
    doc.setTextColor(...MUTE);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(label.toUpperCase(), x + 10, y + 18);
    doc.setTextColor(...INK);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(value, x + 10, y + 40);
  });
  y += 54 + 26;

  /* ---- Trend mini-chart (drawn with rects) ---- */
  if (trends.length) {
    doc.setTextColor(...INK);
    doc.setFontSize(13);
    doc.text("Threats over time", M, y);
    y += 12;
    const chartH = 70;
    const chartW = W - M * 2;
    const maxT = Math.max(...trends.map((t) => t.threats), 1);
    const step = chartW / trends.length;
    trends.forEach((t, i) => {
      const h = (t.threats / maxT) * chartH;
      doc.setFillColor(...DANGER);
      doc.rect(M + i * step, y + chartH - h, Math.max(step - 1.5, 1), h, "F");
    });
    doc.setDrawColor(226, 232, 240);
    doc.line(M, y + chartH, M + chartW, y + chartH);
    y += chartH + 26;
  }

  /* ---- Category table ---- */
  const catTotal = categories.reduce((a, c) => a + c.count, 0) || 1;
  autoTable(doc, {
    startY: y,
    head: [["Fraud category", "Cases", "Share"]],
    body: categories.map((c) => [
      titleCase(c.category),
      c.count.toLocaleString(),
      `${((c.count / catTotal) * 100).toFixed(1)}%`,
    ]),
    theme: "striped",
    headStyles: { fillColor: BRAND, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: M, right: M },
  });
  // @ts-expect-error autotable augments doc at runtime
  y = doc.lastAutoTable.finalY + 24;

  /* ---- Region table ---- */
  autoTable(doc, {
    startY: y,
    head: [["Region", "Reports", "Verified"]],
    body: [...regions]
      .sort((a, b) => b.count - a.count)
      .map((r) => [titleCase(r.region), r.count.toLocaleString(), r.verified.toLocaleString()]),
    theme: "striped",
    headStyles: { fillColor: INK, fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    margin: { left: M, right: M },
  });

  /* ---- Footer ---- */
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p++) {
    doc.setPage(p);
    doc.setTextColor(...MUTE);
    doc.setFontSize(8);
    doc.text(
      "CamShield · AI-powered fraud detection for Cameroon",
      M, doc.internal.pageSize.getHeight() - 24,
    );
    doc.text(
      `Page ${p} of ${pageCount}`,
      W - M, doc.internal.pageSize.getHeight() - 24, { align: "right" },
    );
  }

  doc.save(`camshield-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
