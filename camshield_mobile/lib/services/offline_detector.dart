import '../models/scan_result.dart';

/// On-device fraud detection — a pattern-based rule engine that runs with **no
/// server and no internet**. It's the offline fallback for real-time SMS
/// monitoring and manual scans. Tuned on realistic Cameroonian fraud phrasing
/// (MoMo / Orange Money scams) in French, English and Pidgin.
class OfflineDetector {
  OfflineDetector._();
  static final OfflineDetector instance = OfflineDetector._();

  static String _norm(String s) {
    s = s.toLowerCase();
    const map = {
      'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e', 'à': 'a', 'â': 'a',
      'î': 'i', 'ï': 'i', 'ô': 'o', 'û': 'u', 'ù': 'u', 'ç': 'c',
    };
    final sb = StringBuffer();
    for (final ch in s.split('')) {
      sb.write(map[ch] ?? ch);
    }
    return sb.toString();
  }

  static final List<(RegExp, double, String)> _rules = [
    (RegExp(r'(envoy|donn|entr|communiqu|confirm|saisi|fourni|tap|partag).{0,25}(code|pin|mot de passe|secret|otp)'),
        0.85, 'Demande votre code ou PIN secret'),
    (RegExp(r'send.{0,10}(your )?(pin|code|otp)'),
        0.85, 'Demande votre code (anglais)'),
    (RegExp(r'(code|mot de passe)\s+secret'),
        0.5, 'Mentionne un code secret'),
    (RegExp(r'(envoy|transf|renvoi|verse|depos|paye).{0,30}(\+?237)?\s*6\d[\s.\d]{6,}'),
        0.8, "Demande d'envoyer de l'argent à un numéro"),
    (RegExp(r'felicit|gagn|gagnant|tirage|loterie|cadeau|remport|\bprix\b|selectionn|winner|you (have )?won|congratulat'),
        0.6, 'Annonce un gain ou un cadeau'),
    (RegExp(r'bloqu|suspend|desactiv|reactiv|mise a jour|mettre a jour|reclam|verifi(er|ez).{0,15}(compte|information|identit)|account.{0,10}(block|suspend)'),
        0.55, 'Compte bloqué ou à « vérifier » (urgence)'),
    (RegExp(r'urgent|immediat|derniers? jours?|dernier delai|expire'),
        0.3, "Crée un sentiment d'urgence"),
    (RegExp(r'cliquez|composez le|composer le|appelez le|call.{0,6}\d'),
        0.3, 'Incite à cliquer, composer ou appeler'),
    (RegExp(r'\d[\d .]{2,}\s*(fcfa|xaf|f cfa|frs|frcfa)'),
        0.2, "Mentionne une somme d'argent"),
  ];

  static const _riskyTlds = [
    '.tk', '.xyz', '.top', '.online', '.info', '.ml', '.ga', '.cf', '.buzz', '.click'
  ];
  static const _brandBait = [
    'mtn', 'momo', 'orange', 'money', 'verify', 'secure', 'account', 'login',
    'bank', 'confirm', 'win', 'free'
  ];
  static final _urlPattern = RegExp(r'https?://[^\s]+', caseSensitive: false);

  ScanResult analyseSms(String text) {
    final t = _norm(text);
    double score = 0;
    final reasons = <String>[];

    for (final (pattern, weight, why) in _rules) {
      if (pattern.hasMatch(t)) {
        score += weight;
        reasons.add(why);
      }
    }

    for (final u in _urlPattern.allMatches(t).map((m) => m.group(0)!)) {
      score += 0.4;
      reasons.add('Contient un lien');
      if (_riskyTlds.any(u.contains)) {
        score += 0.4;
        reasons.add('Lien avec une extension à risque');
      }
      if (_brandBait.where(u.contains).length >= 2) {
        score += 0.3;
        reasons.add('Lien imitant une marque connue');
      }
    }
    if (t.contains('bit.ly') || t.contains('tinyurl') || t.contains('cutt.ly')) {
      score += 0.4;
      reasons.add('Lien raccourci');
    }

    final prob = score.clamp(0.0, 1.0);
    final isThreat = prob >= 0.5;
    final seen = <String>{};
    final unique = reasons.where((r) => seen.add(r)).take(4).toList();

    return ScanResult(
      scanType: 'sms',
      payload: text,
      isThreat: isThreat,
      label: isThreat ? 'fraude (hors-ligne)' : 'légitime (hors-ligne)',
      probability: prob,
      riskLevel: prob >= 0.7 ? 'red' : (prob >= 0.5 ? 'amber' : 'green'),
      explanation: isThreat
          ? 'Analyse hors-ligne : ce message présente plusieurs signes de fraude. Ne partagez jamais votre PIN ni votre code.'
          : 'Analyse hors-ligne : aucun signe fort de fraude détecté. Restez néanmoins prudent.',
      reasons: unique,
      createdAt: DateTime.now(),
    );
  }

  ScanResult analyseUrl(String url) {
    final lu = _norm(url);
    double score = 0;
    final reasons = <String>[];
    if (_riskyTlds.any(lu.contains)) {
      score += 0.6;
      reasons.add('Extension de domaine à risque');
    }
    if (_brandBait.where(lu.contains).length >= 2) {
      score += 0.5;
      reasons.add('Imite une marque (MoMo, Orange, banque…)');
    }
    if (RegExp(r'\d{1,3}(\.\d{1,3}){3}').hasMatch(lu)) {
      score += 0.4;
      reasons.add("Adresse IP au lieu d'un nom de domaine");
    }
    if (lu.contains('@') ||
        lu.contains('bit.ly') ||
        lu.contains('tinyurl') ||
        lu.contains('cutt.ly')) {
      score += 0.3;
      reasons.add('Lien raccourci ou trompeur');
    }
    final prob = score.clamp(0.0, 1.0);
    final isThreat = prob >= 0.5;
    return ScanResult(
      scanType: 'url',
      payload: url,
      isThreat: isThreat,
      label: isThreat ? 'phishing (hors-ligne)' : 'sûr (hors-ligne)',
      probability: prob,
      riskLevel: prob >= 0.7 ? 'red' : (prob >= 0.4 ? 'amber' : 'green'),
      explanation: isThreat
          ? 'Analyse hors-ligne : ce lien présente des caractéristiques de phishing.'
          : 'Analyse hors-ligne : aucun signe fort de phishing.',
      reasons: reasons.take(4).toList(),
      createdAt: DateTime.now(),
    );
  }
}
