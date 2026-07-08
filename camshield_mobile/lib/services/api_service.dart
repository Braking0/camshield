import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/scan_result.dart';

class ApiService {
  ApiService._();
  static final ApiService instance = ApiService._();

  static const _kBaseUrl = 'camshield_base_url';
  static const _kAccess = 'camshield_access';
  static const _kRefresh = 'camshield_refresh';
  static const defaultBaseUrl = 'http://10.0.2.2:8000/api';

  late final Dio _dio;
  SharedPreferences? _prefs;

  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
    _dio = Dio(BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 8),
      receiveTimeout: const Duration(seconds: 8),
      headers: {'Content-Type': 'application/json'},
    ));
    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) {
        final t = accessToken;
        if (t != null) options.headers['Authorization'] = 'Bearer $t';
        handler.next(options);
      },
      onError: (e, handler) async {
        if (e.response?.statusCode == 401 && refreshToken != null) {
          try {
            if (await _refresh()) {
              final opts = e.requestOptions;
              opts.headers['Authorization'] = 'Bearer $accessToken';
              return handler.resolve(await _dio.fetch(opts));
            }
          } catch (_) {}
        }
        handler.next(e);
      },
    ));
  }

  String get baseUrl => _prefs?.getString(_kBaseUrl) ?? defaultBaseUrl;
  Future<void> setBaseUrl(String url) async {
    await _prefs?.setString(_kBaseUrl, url);
    _dio.options.baseUrl = url;
  }

  String? get accessToken => _prefs?.getString(_kAccess);
  String? get refreshToken => _prefs?.getString(_kRefresh);
  bool get isLoggedIn => accessToken != null;

  Future<void> _saveTokens(String a, String? r) async {
    await _prefs?.setString(_kAccess, a);
    if (r != null) await _prefs?.setString(_kRefresh, r);
  }

  Future<void> logout() async {
    await _prefs?.remove(_kAccess);
    await _prefs?.remove(_kRefresh);
  }

  Future<bool> _refresh() async {
    final r = await _dio.post('/auth/refresh', data: {'refresh': refreshToken});
    if (r.statusCode == 200) {
      await _saveTokens(r.data['access'] as String, null);
      return true;
    }
    return false;
  }

  Future<void> login(String u, String p) async {
    final r = await _dio.post('/auth/login', data: {'username': u, 'password': p});
    await _saveTokens(r.data['access'] as String, r.data['refresh'] as String);
  }

  Future<void> register(String u, String p, String e, String ph) async {
    await _dio.post('/auth/register',
        data: {'username': u, 'password': p, 'email': e, 'phone': ph});
  }

  Future<ScanResult> scanSms(String text) async {
    final r = await _dio.post('/scan/sms', data: {'text': text});
    return ScanResult.fromJson(r.data as Map<String, dynamic>);
  }

  Future<ScanResult> scanUrl(String url) async {
    final r = await _dio.post('/scan/url', data: {'url': url});
    return ScanResult.fromJson(r.data as Map<String, dynamic>);
  }

  Future<Map<String, dynamic>?> threatCheck(String value) async {
    try {
      final r = await _dio.post('/threat/check', data: {'value': value});
      return r.data as Map<String, dynamic>;
    } catch (_) {
      return null;
    }
  }

  Future<List<ScanResult>> history() async {
    final r = await _dio.get('/scan/history');
    return (r.data as List)
        .map((e) => ScanResult.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<void> submitReport({
    required String type,
    required String content,
    String category = '',
    String region = '',
  }) async {
    await _dio.post('/reports', data: {
      'report_type': type,
      'content': content,
      'category': category,
      'region': region,
    });
  }
}
