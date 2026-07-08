import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../models/scan_result.dart';
import '../providers/auth_provider.dart';
import '../providers/monitor_provider.dart';
import '../providers/theme_provider.dart';
import '../theme.dart';
import '../widgets/common.dart';
import '../widgets/mini_chart.dart';
import '../widgets/animated_counter.dart';
import '../widgets/result_sheet.dart';
import 'scan_screen.dart';
import 'report_screen.dart';
import 'education_screen.dart';
import 'history_screen.dart';
import 'assistant_screen.dart';
import 'settings_screen.dart';
import 'login_screen.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final monitor = context.watch<MonitorProvider>();
    final theme = context.watch<ThemeProvider>();

    return Scaffold(
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () =>
            Navigator.push(context, fadeRoute(const AssistantScreen())),
        backgroundColor: AppColors.brand,
        icon: const Icon(Icons.auto_awesome_rounded, color: Colors.white),
        label: const Text('Assistant', style: TextStyle(color: Colors.white)),
      ),
      appBar: AppBar(
        titleSpacing: 20,
        title: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                gradient: AppColors.brandGradient,
                borderRadius: BorderRadius.circular(9),
              ),
              child: const Icon(Icons.shield_rounded,
                  color: Colors.white, size: 18),
            ),
            const SizedBox(width: 10),
            const Text('CamShield',
                style: TextStyle(fontWeight: FontWeight.w700)),
          ],
        ),
        actions: [
          IconButton(
            icon: Icon(theme.dark
                ? Icons.light_mode_rounded
                : Icons.dark_mode_rounded),
            onPressed: theme.toggle,
          ),
          IconButton(
            icon: const Icon(Icons.settings_rounded),
            onPressed: () =>
                Navigator.push(context, fadeRoute(const SettingsScreen())),
          ),
          IconButton(
            icon: const Icon(Icons.logout_rounded),
            onPressed: () async {
              await context.read<AuthProvider>().logout();
              if (context.mounted) {
                Navigator.pushReplacement(
                    context, fadeRoute(const LoginScreen()));
              }
            },
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          _ProtectionHero(monitor: monitor),
          const SizedBox(height: 16),
          _StatsRow(monitor: monitor),
          const SizedBox(height: 16),
          _WeeklyCard(monitor: monitor),
          const SizedBox(height: 24),
          const SectionHeader('Actions rapides'),
          const SizedBox(height: 12),
          const _QuickActions(),
          const SizedBox(height: 24),
          SectionHeader(
            'Détections récentes',
            action: monitor.recent.isNotEmpty ? 'Tout voir' : null,
            onAction: () =>
                Navigator.push(context, fadeRoute(const HistoryScreen())),
          ),
          const SizedBox(height: 12),
          if (monitor.recent.isEmpty)
            const _EmptyRecent()
          else
            ...monitor.recent.take(4).map((r) => _RecentTile(result: r)),
        ],
      ),
    );
  }
}

class _ProtectionHero extends StatefulWidget {
  final MonitorProvider monitor;
  const _ProtectionHero({required this.monitor});

  @override
  State<_ProtectionHero> createState() => _ProtectionHeroState();
}

class _ProtectionHeroState extends State<_ProtectionHero>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse;

  @override
  void initState() {
    super.initState();
    _pulse = AnimationController(
        vsync: this, duration: const Duration(seconds: 2))
      ..repeat();
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final on = widget.monitor.monitoring;
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(
        gradient: on
            ? AppColors.brandGradient
            : LinearGradient(
                colors: [Colors.grey.shade500, Colors.grey.shade700],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight),
        borderRadius: BorderRadius.circular(26),
      ),
      child: Column(
        children: [
          SizedBox(
            height: 96,
            width: 96,
            child: Stack(
              alignment: Alignment.center,
              children: [
                if (on)
                  AnimatedBuilder(
                    animation: _pulse,
                    builder: (_, __) {
                      final v = _pulse.value;
                      return Container(
                        width: 60 + 40 * v,
                        height: 60 + 40 * v,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withOpacity(0.25 * (1 - v)),
                        ),
                      );
                    },
                  ),
                Container(
                  width: 64,
                  height: 64,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: Colors.white.withOpacity(0.18),
                  ),
                  child: Icon(
                    on ? Icons.shield_rounded : Icons.shield_outlined,
                    color: Colors.white,
                    size: 34,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          Text(on ? 'Protection active' : 'Protection inactive',
              style: const TextStyle(
                  color: Colors.white,
                  fontSize: 21,
                  fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text(
            on
                ? 'Vos SMS sont analysés en temps réel'
                : 'Activez pour surveiller vos SMS',
            style: TextStyle(color: Colors.white.withOpacity(0.9)),
          ),
          if (on && widget.monitor.lastCheck != null)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Text(
                'Dernière vérification : ${widget.monitor.lastCheck}',
                style: TextStyle(
                    color: Colors.white.withOpacity(0.75), fontSize: 12),
              ),
            ),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: on ? Colors.grey.shade800 : AppColors.brandDark,
              ),
              onPressed: () async {
                if (on) {
                  widget.monitor.disableMonitoring();
                } else {
                  final ok = await widget.monitor.enableMonitoring();
                  if (!ok && context.mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                          content: Text(
                              'Permission SMS refusée. Activez-la dans les paramètres.')),
                    );
                  }
                }
              },
              child: Text(on ? 'Désactiver' : 'Activer la protection'),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatsRow extends StatelessWidget {
  final MonitorProvider monitor;
  const _StatsRow({required this.monitor});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.radar_rounded,
                      color: AppColors.brand, size: 22),
                  const SizedBox(height: 10),
                  AnimatedCounter(monitor.analysed,
                      style: const TextStyle(
                          fontSize: 26, fontWeight: FontWeight.w700)),
                  Text('Messages analysés',
                      style: TextStyle(
                          fontSize: 12.5, color: Colors.grey.shade600)),
                ],
              ),
            ),
          ),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(Icons.gpp_good_rounded,
                      color: AppColors.danger, size: 22),
                  const SizedBox(height: 10),
                  AnimatedCounter(monitor.threatsBlocked,
                      style: const TextStyle(
                          fontSize: 26, fontWeight: FontWeight.w700)),
                  Text('Menaces bloquées',
                      style: TextStyle(
                          fontSize: 12.5, color: Colors.grey.shade600)),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}

class _WeeklyCard extends StatelessWidget {
  final MonitorProvider monitor;
  const _WeeklyCard({required this.monitor});

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.insights_rounded,
                    color: AppColors.brand, size: 20),
                const SizedBox(width: 8),
                const Text('Menaces cette semaine',
                    style: TextStyle(fontWeight: FontWeight.w700)),
              ],
            ),
            const SizedBox(height: 14),
            MiniBarChart(
                values: monitor.weeklyThreats, color: AppColors.danger),
          ],
        ),
      ),
    );
  }
}

class _QuickActions extends StatelessWidget {
  const _QuickActions();

  @override
  Widget build(BuildContext context) {
    final items = <(IconData, String, Color, Widget)>[
      (Icons.radar_rounded, 'Analyser', AppColors.brand, const ScanScreen()),
      (Icons.flag_rounded, 'Signaler', AppColors.amber, const ReportScreen()),
      (Icons.school_rounded, 'Apprendre', const Color(0xFF6366F1),
          const EducationScreen()),
      (Icons.history_rounded, 'Historique', const Color(0xFF0891B2),
          const HistoryScreen()),
    ];
    return GridView.count(
      crossAxisCount: 4,
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      mainAxisSpacing: 12,
      crossAxisSpacing: 12,
      childAspectRatio: 0.8,
      children: items.map((it) {
        return InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => Navigator.push(context, fadeRoute(it.$4)),
          child: Column(
            children: [
              Container(
                height: 56,
                width: 56,
                decoration: BoxDecoration(
                  color: it.$3.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(18),
                ),
                child: Icon(it.$1, color: it.$3, size: 26),
              ),
              const SizedBox(height: 8),
              Text(it.$2,
                  style: const TextStyle(
                      fontSize: 12.5, fontWeight: FontWeight.w600)),
            ],
          ),
        );
      }).toList(),
    );
  }
}

class _RecentTile extends StatelessWidget {
  final ScanResult result;
  const _RecentTile({required this.result});

  @override
  Widget build(BuildContext context) {
    final color = AppColors.forRisk(result.effectiveRisk);
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: ListTile(
        onTap: () => ResultSheet.show(context, result),
        leading: Container(
          width: 42,
          height: 42,
          decoration: BoxDecoration(
            color: color.withOpacity(0.12),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Icon(
            result.isThreat
                ? Icons.gpp_maybe_rounded
                : Icons.verified_user_rounded,
            color: color,
          ),
        ),
        title:
            Text(result.payload, maxLines: 1, overflow: TextOverflow.ellipsis),
        subtitle: Text(
          '${result.scanType.toUpperCase()} · ${DateFormat.Hm().format(result.createdAt)}',
          style: const TextStyle(fontSize: 12),
        ),
        trailing: RiskBadge(result.effectiveRisk),
      ),
    );
  }
}

class _EmptyRecent extends StatelessWidget {
  const _EmptyRecent();

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          children: [
            Icon(Icons.inbox_rounded, size: 40, color: Colors.grey.shade400),
            const SizedBox(height: 10),
            Text('Aucune détection pour l’instant',
                style: TextStyle(color: Colors.grey.shade600)),
            const SizedBox(height: 4),
            Text('Activez la protection ou analysez un message',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.grey.shade500, fontSize: 13)),
          ],
        ),
      ),
    );
  }
}
