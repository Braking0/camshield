import 'package:flutter/foundation.dart';
import '../services/api_service.dart';

class AuthProvider extends ChangeNotifier {
  final _api = ApiService.instance;
  bool get isLoggedIn => _api.isLoggedIn;
  bool _busy = false;
  bool get busy => _busy;
  String? _error;
  String? get error => _error;

  Future<bool> login(String u, String p) async {
    _busy = true; _error = null; notifyListeners();
    try {
      await _api.login(u.trim(), p);
      return true;
    } catch (_) {
      _error = 'Identifiants incorrects ou serveur injoignable.';
      return false;
    } finally { _busy = false; notifyListeners(); }
  }

  Future<bool> register(String u, String p, String e, String ph) async {
    _busy = true; _error = null; notifyListeners();
    try {
      await _api.register(u.trim(), p, e.trim(), ph.trim());
      await _api.login(u.trim(), p);
      return true;
    } catch (_) {
      _error = 'Inscription impossible. Vérifiez vos informations.';
      return false;
    } finally { _busy = false; notifyListeners(); }
  }

  Future<void> logout() async { await _api.logout(); notifyListeners(); }
}
