import 'dart:async';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:intl/intl.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/scan_result.dart';
import '../services/api_service.dart';
import '../services/sms_service.dart';
import '../services/notification_service.dart';
import '../services/offline_detector.dart';
import '../services/community.dart';

class MonitorProvider extends ChangeNotifier {
  MonitorProvider() {
    _load();
  }

  final _api = ApiService.instance;
  final _sms = SmsService.instance;
  final _notif = NotificationService.instance;

  static const _kRecent = 'camshield_recent';

  bool _monitoring = false;
  bool get monitoring => _monitoring;
  bool _permissionGranted = false;
  bool get permissionGranted => _permissionGranted;

  Timer? _pollTimer;
  int _lastSeenMillis = 0; // only react to messages newer than this
  String? _lastCheck;
  String? get lastCheck => _lastCheck; // shown in the UI so polling is visible

  final List<ScanResult> _recent = [];
  List<ScanResult> get recent => List.unmodifiable(_recent);
  int get analysed => _recent.length;
  int get threatsBlocked => _recent.where((r) => r.isThreat).length;

  List<int> get weeklyThreats {
    final now = DateTime.now();
    final buckets = List<int>.filled(7, 0);
    for (final r in _recent) {
      if (!r.isThreat) continue;
      final days = now.difference(r.createdAt).inDays;
      if (days >= 0 && days < 7) buckets[6 - days]++;
    }
    return buckets;
  }

  // ---- persistence -------------------------------------------------------
  Future<void> _load() async {
    try {
      final p = await SharedPreferences.getInstance();
      final raw = p.getString(_kRecent);
      if (raw != null) {
        final list = (jsonDecode(raw) as List)
            .map((e) => ScanResult.fromJson(e as Map<String, dynamic>))
            .toList();
        _recent
          ..clear()
          ..addAll(list);
        notifyListeners();
      }
    } catch (_) {}
  }

  Future<void> _save() async {
    try {
      final p = await SharedPreferences.getInstance();
      await p.setString(
          _kRecent, jsonEncode(_recent.map((r) => r.toJson()).toList()));
    } catch (_) {}
  }

  Future<void> clearHistory() async {
    _recent.clear();
    notifyListeners();
    await _save();
  }

  // ---- monitoring --------------------------------------------------------
  Future<bool> enableMonitoring() async {
    try {
      final granted = await _sms.requestPermission();
      _permissionGranted = granted;
      if (!granted) {
        notifyListeners();
        return false;
      }
      try {
        await _notif.requestPermission();
      } catch (_) {}

      // Watermark: only messages that arrive AFTER this moment are scanned.
      _lastSeenMillis = DateTime.now().millisecondsSinceEpoch;

      _pollTimer?.cancel();
      _pollTimer =
          Timer.periodic(const Duration(seconds: 4), (_) => _pollInbox());

      _monitoring = true;
      _lastCheck = DateFormat.Hms().format(DateTime.now());
      notifyListeners();
      // run one immediately so a message that just arrived is caught fast
      _pollInbox();
      return true;
    } catch (_) {
      _monitoring = false;
      notifyListeners();
      return false;
    }
  }

  void disableMonitoring() {
    _monitoring = false;
    _pollTimer?.cancel();
    _pollTimer = null;
    notifyListeners();
  }

  Future<void> _pollInbox() async {
    if (!_monitoring) return;
    _lastCheck = DateFormat.Hms().format(DateTime.now());
    try {
      final msgs = await _sms.readInbox(limit: 10);
      // oldest-first so multiple new messages are processed in order
      msgs.sort((a, b) => (a.date ?? 0).compareTo(b.date ?? 0));
      for (final m in msgs) {
        final d = m.date ?? 0;
        if (d > _lastSeenMillis) {
          _lastSeenMillis = d;
          await _handleIncoming(m.body ?? '', m.address ?? '');
        }
      }
    } catch (_) {}
    notifyListeners();
  }

  Future<void> _handleIncoming(String body, String address) async {
    if (!_monitoring || body.trim().isEmpty) return;
    ScanResult result;
    try {
      result = await _api.scanSms(body);
    } catch (_) {
      result = OfflineDetector.instance.analyseSms(body);
    }
    // Crowd-sourced check on the sender number and the message body.
    final community =
        await _api.threatCheck(address.isNotEmpty ? address : body);
    result = applyCommunity(result, community);

    _recent.insert(0, result);
    if (_recent.length > 50) _recent.removeLast();
    notifyListeners();
    await _save();
    if (result.isThreat) {
      await _notif.showFraudAlert(
        title: '⚠️ SMS frauduleux détecté',
        body: result.explanation.isNotEmpty
            ? result.explanation
            : 'Ce message présente des signes de fraude. Ne partagez jamais votre PIN.',
        payload: body,
      );
    }
  }

  void addManual(ScanResult r) {
    _recent.insert(0, r);
    if (_recent.length > 50) _recent.removeLast();
    notifyListeners();
    _save();
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }
}
