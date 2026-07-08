import '../models/scan_result.dart';

/// Crowd-sourced threat intelligence: if the community has already flagged this
/// number or link, upgrade the verdict to a confirmed threat. This is how one
/// person's report protects everyone else.
ScanResult applyCommunity(ScanResult r, Map<String, dynamic>? c) {
  if (c == null || c['listed'] != true) return r;
  final count = c['report_count'] ?? 0;
  final reasons = <String>[
    '⚠️ Signalé par la communauté ($count signalement(s))',
    ...r.reasons,
  ];
  return r.copyWith(
    isThreat: true,
    probability: r.probability < 0.9 ? 0.9 : r.probability,
    riskLevel: 'red',
    reasons: reasons,
    explanation:
        'Ce contact ou lien a été vérifié comme frauduleux par la communauté CamShield. ${r.explanation}',
  );
}
