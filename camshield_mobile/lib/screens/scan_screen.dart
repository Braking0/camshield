import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/monitor_provider.dart';
import '../services/api_service.dart';
import '../services/offline_detector.dart';
import '../services/community.dart';
import '../theme.dart';
import '../widgets/result_sheet.dart';

class ScanScreen extends StatefulWidget {
  const ScanScreen({super.key});
  @override
  State<ScanScreen> createState() => _ScanScreenState();
}

class _ScanScreenState extends State<ScanScreen> {
  bool _sms = true;
  final _input = TextEditingController();
  bool _loading = false;
  String? _error;

  @override
  void dispose() { _input.dispose(); super.dispose(); }

  Future<void> _scan() async {
    final text = _input.text.trim();
    if (text.isEmpty) return;
    setState(() { _loading = true; _error = null; });
    try {
      var result = _sms
          ? await ApiService.instance.scanSms(text)
          : await ApiService.instance.scanUrl(text);
      // Crowd-sourced check: has the community already flagged this?
      result = applyCommunity(result, await ApiService.instance.threatCheck(text));
      if (!mounted) return;
      context.read<MonitorProvider>().addManual(result);
      await ResultSheet.show(context, result);
    } catch (_) {
      // Offline fallback — analyse on-device instead of failing.
      final result = _sms
          ? OfflineDetector.instance.analyseSms(text)
          : OfflineDetector.instance.analyseUrl(text);
      if (!mounted) return;
      context.read<MonitorProvider>().addManual(result);
      await ResultSheet.show(context, result);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Analyser')),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsets.all(4),
              decoration: BoxDecoration(
                color: Theme.of(context).cardColor,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0x14000000)),
              ),
              child: Row(children: [
                _seg('SMS', Icons.sms_rounded, _sms,
                    () => setState(() => _sms = true)),
                _seg('Lien', Icons.link_rounded, !_sms,
                    () => setState(() => _sms = false)),
              ]),
            ),
            const SizedBox(height: 20),
            TextField(
              controller: _input,
              maxLines: _sms ? 5 : 1,
              keyboardType:
                  _sms ? TextInputType.multiline : TextInputType.url,
              decoration: InputDecoration(
                hintText: _sms
                    ? 'Collez le message SMS ici…'
                    : 'http://exemple.com/connexion',
              ),
            ),
            if (_error != null) ...[
              const SizedBox(height: 14),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.dangerSoft,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(_error!,
                    style: const TextStyle(color: AppColors.danger)),
              ),
            ],
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: _loading ? null : _scan,
              icon: _loading
                  ? const SizedBox(
                      height: 20, width: 20,
                      child: CircularProgressIndicator(
                          strokeWidth: 2, color: Colors.white))
                  : const Icon(Icons.shield_rounded),
              label: Text(_loading ? 'Analyse…' : 'Analyser maintenant'),
            ),
            const SizedBox(height: 24),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.brandSoft.withOpacity(0.5),
                borderRadius: BorderRadius.circular(16),
              ),
              child: Row(children: [
                const Icon(Icons.lightbulb_outline_rounded,
                    color: AppColors.brandDark),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    'Activez la protection en temps réel depuis l’accueil pour analyser automatiquement chaque SMS reçu.',
                    style: TextStyle(
                        color: AppColors.brandDark.withOpacity(0.9),
                        fontSize: 13.5),
                  ),
                ),
              ]),
            ),
          ],
        ),
      ),
    );
  }

  Widget _seg(String label, IconData icon, bool active, VoidCallback onTap) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            color: active ? AppColors.brand : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(icon,
                  size: 18,
                  color: active ? Colors.white : Colors.grey.shade600),
              const SizedBox(width: 8),
              Text(label,
                  style: TextStyle(
                      color: active ? Colors.white : Colors.grey.shade700,
                      fontWeight: FontWeight.w600)),
            ],
          ),
        ),
      ),
    );
  }
}
