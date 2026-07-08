import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../providers/monitor_provider.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/result_sheet.dart';

class HistoryScreen extends StatelessWidget {
  const HistoryScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final monitor = context.watch<MonitorProvider>();
    final items = monitor.recent;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Historique'),
        actions: [
          if (items.isNotEmpty)
            IconButton(
              icon: const Icon(Icons.delete_outline_rounded),
              tooltip: 'Effacer',
              onPressed: () async {
                final ok = await showDialog<bool>(
                  context: context,
                  builder: (_) => AlertDialog(
                    shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(20)),
                    title: const Text('Effacer l\'historique ?'),
                    content: const Text(
                        'Toutes les détections enregistrées seront supprimées.'),
                    actions: [
                      TextButton(
                          onPressed: () => Navigator.pop(context, false),
                          child: const Text('Annuler')),
                      FilledButton(
                          onPressed: () => Navigator.pop(context, true),
                          child: const Text('Effacer')),
                    ],
                  ),
                );
                if (ok == true) monitor.clearHistory();
              },
            ),
        ],
      ),
      body: items.isEmpty
          ? _empty()
          : ListView.builder(
              padding: const EdgeInsets.all(20),
              itemCount: items.length,
              itemBuilder: (_, i) {
                final r = items[i];
                final color = AppColors.forRisk(r.effectiveRisk);
                return Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    onTap: () => ResultSheet.show(context, r),
                    leading: Container(
                      width: 42,
                      height: 42,
                      decoration: BoxDecoration(
                        color: color.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Icon(
                        r.isThreat
                            ? Icons.gpp_maybe_rounded
                            : Icons.verified_user_rounded,
                        color: color,
                      ),
                    ),
                    title: Text(r.payload,
                        maxLines: 1, overflow: TextOverflow.ellipsis),
                    subtitle: Text(
                      '${r.scanType.toUpperCase()} · ${DateFormat('d MMM, HH:mm').format(r.createdAt)}',
                      style: const TextStyle(fontSize: 12),
                    ),
                    trailing: RiskBadge(r.effectiveRisk),
                  ),
                );
              },
            ),
    );
  }

  Widget _empty() => ListView(
        children: [
          const SizedBox(height: 140),
          Icon(Icons.history_rounded, size: 48, color: Colors.grey.shade400),
          const SizedBox(height: 12),
          Center(
            child: Text('Aucune analyse enregistrée.',
                style: TextStyle(color: Colors.grey.shade600)),
          ),
          const SizedBox(height: 4),
          Center(
            child: Text('Analysez un message ou activez la protection.',
                style: TextStyle(color: Colors.grey.shade500, fontSize: 13)),
          ),
        ],
      );
}
