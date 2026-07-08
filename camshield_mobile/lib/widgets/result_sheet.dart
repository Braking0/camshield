import 'package:flutter/material.dart';
import '../models/scan_result.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/risk_ring.dart';
import '../screens/report_screen.dart';

/// Rich result sheet — animated risk ring, verdict, reasons, explanation.
class ResultSheet extends StatelessWidget {
  final ScanResult result;
  const ResultSheet({required this.result, super.key});

  static Future<void> show(BuildContext context, ScanResult result) {
    return showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => ResultSheet(result: result),
    );
  }

  @override
  Widget build(BuildContext context) {
    final color = AppColors.forRisk(result.effectiveRisk);
    final threat = result.isThreat;
    final surface = Theme.of(context).scaffoldBackgroundColor;

    return Container(
      decoration: BoxDecoration(
        color: surface,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(30)),
      ),
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Center(
              child: Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: Colors.grey.withOpacity(0.4),
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
            ),
            const SizedBox(height: 18),
            Center(
              child: RiskRing(
                probability: result.probability,
                riskLevel: result.effectiveRisk,
                size: 150,
              ),
            ),
            const SizedBox(height: 18),
            Center(
              child: Text(
                threat ? 'Menace détectée' : 'Aucun danger détecté',
                style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700),
              ),
            ),
            const SizedBox(height: 4),
            Center(
              child: RiskBadge(result.effectiveRisk),
            ),
            const SizedBox(height: 22),

            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.08),
                borderRadius: BorderRadius.circular(14),
              ),
              child: Text(result.payload,
                  style: const TextStyle(fontSize: 14, height: 1.4)),
            ),

            if (result.reasons.isNotEmpty) ...[
              const SizedBox(height: 18),
              const Text('Signes détectés',
                  style: TextStyle(fontWeight: FontWeight.w700)),
              const SizedBox(height: 8),
              ...result.reasons.map((r) => Padding(
                    padding: const EdgeInsets.only(bottom: 8),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Icon(Icons.error_outline_rounded,
                            size: 18, color: color),
                        const SizedBox(width: 10),
                        Expanded(
                            child: Text(r,
                                style: const TextStyle(fontSize: 14, height: 1.4))),
                      ],
                    ),
                  )),
            ],

            const SizedBox(height: 16),
            const Text('Explication',
                style: TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 6),
            Text(
              result.explanation.isNotEmpty
                  ? result.explanation
                  : 'Aucun signe fort de fraude. Restez prudent avec les liens et les codes.',
              style: const TextStyle(fontSize: 15, height: 1.5),
            ),

            if (threat) ...[
              const SizedBox(height: 16),
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppColors.dangerSoft,
                  borderRadius: BorderRadius.circular(14),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.info_rounded,
                        color: AppColors.danger, size: 20),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Ne partagez jamais votre PIN ou OTP, et ne cliquez pas sur les liens inconnus.',
                        style: TextStyle(
                            color: AppColors.danger.withOpacity(0.9),
                            fontSize: 13.5),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: 22),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () {
                      Navigator.pop(context);
                      Navigator.push(
                        context,
                        fadeRoute(ReportScreen(
                          prefillContent: result.payload,
                          prefillType: result.scanType,
                        )),
                      );
                    },
                    icon: const Icon(Icons.flag_rounded, size: 18),
                    label: const Text('Signaler'),
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size.fromHeight(52),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16)),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: FilledButton(
                    onPressed: () => Navigator.pop(context),
                    child: const Text('Compris'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
