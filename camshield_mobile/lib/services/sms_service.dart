import 'package:another_telephony/telephony.dart';

class SmsService {
  SmsService._();
  static final SmsService instance = SmsService._();
  final Telephony _telephony = Telephony.instance;

  Future<bool> requestPermission() async {
    try {
      final granted = await _telephony.requestPhoneAndSmsPermissions;
      return granted ?? false;
    } catch (_) {
      return false;
    }
  }

  /// Read recent inbox messages straight from the phone's SMS store. Far more
  /// reliable than the SMS broadcast (blocked by MIUI/HiOS). We request only
  /// ADDRESS/BODY/DATE and sort in Dart — DATE is always populated, unlike ID.
  Future<List<SmsMessage>> readInbox({int limit = 10}) async {
    try {
      final all = await _telephony.getInboxSms(
        columns: [SmsColumn.ADDRESS, SmsColumn.BODY, SmsColumn.DATE],
      );
      all.sort((a, b) => (b.date ?? 0).compareTo(a.date ?? 0)); // newest first
      return all.take(limit).toList();
    } catch (_) {
      return [];
    }
  }
}
