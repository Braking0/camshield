class ScanResult {
  final int? id;
  final String scanType;
  final String payload;
  final bool isThreat;
  final String label;
  final double probability;
  final String riskLevel;
  final String category;
  final String explanation;
  final List<String> reasons;
  final DateTime createdAt;

  ScanResult({
    this.id,
    required this.scanType,
    required this.payload,
    required this.isThreat,
    required this.label,
    required this.probability,
    this.riskLevel = '',
    this.category = '',
    this.explanation = '',
    this.reasons = const [],
    required this.createdAt,
  });

  String get effectiveRisk {
    if (riskLevel.isNotEmpty) return riskLevel;
    if (!isThreat) return 'green';
    return probability >= 0.7 ? 'red' : 'amber';
  }

  ScanResult copyWith({
    bool? isThreat,
    double? probability,
    String? riskLevel,
    String? explanation,
    List<String>? reasons,
  }) =>
      ScanResult(
        id: id,
        scanType: scanType,
        payload: payload,
        isThreat: isThreat ?? this.isThreat,
        label: label,
        probability: probability ?? this.probability,
        riskLevel: riskLevel ?? this.riskLevel,
        category: category,
        explanation: explanation ?? this.explanation,
        reasons: reasons ?? this.reasons,
        createdAt: createdAt,
      );

  Map<String, dynamic> toJson() => {
        'scan_type': scanType,
        'payload': payload,
        'is_threat': isThreat,
        'label': label,
        'probability': probability,
        'risk_level': riskLevel,
        'category': category,
        'explanation': explanation,
        'reasons': reasons,
        'created_at': createdAt.toIso8601String(),
      };

  factory ScanResult.fromJson(Map<String, dynamic> j) => ScanResult(
        id: j['id'] as int?,
        scanType: j['scan_type'] as String? ?? 'sms',
        payload: j['payload'] as String? ?? '',
        isThreat: j['is_threat'] as bool? ?? false,
        label: j['label'] as String? ?? '',
        probability: (j['probability'] as num?)?.toDouble() ?? 0,
        riskLevel: j['risk_level'] as String? ?? '',
        category: j['category'] as String? ?? '',
        explanation: j['explanation'] as String? ?? '',
        reasons: (j['reasons'] as List?)?.map((e) => e.toString()).toList() ??
            const [],
        createdAt: DateTime.tryParse(j['created_at'] as String? ?? '') ??
            DateTime.now(),
      );
}
