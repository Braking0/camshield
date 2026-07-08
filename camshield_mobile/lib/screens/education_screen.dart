import 'package:flutter/material.dart';
import '../theme.dart';

/// Fraud-awareness micro-module — French lessons, golden rules, and a short
/// interactive quiz for engagement.
class EducationScreen extends StatelessWidget {
  const EducationScreen({super.key});

  static final _lessons = <_Lesson>[
    _Lesson(
      icon: Icons.card_giftcard_rounded,
      color: const Color(0xFF6366F1),
      title: 'Faux gains et promotions',
      summary: 'Vous avez « gagné » de l’argent ? Méfiance.',
      body:
          'Les fraudeurs envoient des SMS annonçant un gain (« Félicitations ! Vous avez gagné 100 000 FCFA ») pour vous pousser à cliquer sur un lien ou à donner votre code PIN.\n\n• MTN et Orange n’organisent jamais de tirage par SMS demandant votre code.\n• Ne cliquez pas sur les liens de récompense.\n• Un vrai gain n’exige jamais votre code secret.',
    ),
    _Lesson(
      icon: Icons.lock_clock_rounded,
      color: AppColors.danger,
      title: 'Compte bloqué / urgence',
      summary: 'On vous presse d’agir « immédiatement » ?',
      body:
          'Un message prétend que votre compte Mobile Money sera bloqué et vous demande de « vérifier » vos informations ou d’envoyer votre PIN.\n\n• L’urgence est une tactique pour vous faire paniquer.\n• Aucun opérateur ne bloque un compte par SMS de ce type.\n• Ne communiquez jamais votre PIN, même « pour sécuriser ».',
    ),
    _Lesson(
      icon: Icons.swap_horiz_rounded,
      color: AppColors.amber,
      title: 'Transfert « par erreur »',
      summary: 'Un inconnu dit vous avoir envoyé de l’argent ?',
      body:
          'Vous recevez un faux SMS de réception, puis un appel : « J’ai envoyé de l’argent par erreur, renvoie-le-moi ! » En réalité, aucun transfert n’a eu lieu.\n\n• Vérifiez toujours votre solde réel via l’application ou le code USSD officiel.\n• Ne renvoyez jamais d’argent sur la base d’un simple SMS.',
    ),
    _Lesson(
      icon: Icons.support_agent_rounded,
      color: const Color(0xFF0891B2),
      title: 'Faux agent / fausse banque',
      summary: 'Un « agent » connaît votre solde et vous appelle ?',
      body:
          'Des fraudeurs se font passer pour un agent MTN/Orange ou votre banque. Ils citent parfois votre solde pour vous mettre en confiance, puis demandent votre PIN ou un code de « mise à jour ».\n\n• Un vrai agent ne demande jamais votre PIN.\n• Raccrochez et appelez le service client officiel vous-même.',
    ),
    _Lesson(
      icon: Icons.password_rounded,
      color: const Color(0xFF7C3AED),
      title: 'Demande d’OTP',
      summary: 'On vous demande votre code à usage unique ?',
      body:
          'Le code OTP (à usage unique) sert à valider une opération. Un fraudeur peut lancer une transaction sur votre compte, puis vous appeler pour obtenir l’OTP reçu par SMS.\n\n• L’OTP est strictement personnel.\n• Ne le communiquez à personne, même à un « agent ».',
    ),
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Apprendre')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const _GoldenRules(),
          const SizedBox(height: 24),
          const Text('Types d’arnaques courantes',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          ..._lessons.map((l) => _LessonCard(lesson: l)),
          const SizedBox(height: 24),
          const Text('Testez vos connaissances',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          const SizedBox(height: 12),
          const _QuizCard(),
        ],
      ),
    );
  }
}

class _GoldenRules extends StatelessWidget {
  const _GoldenRules();
  static const _rules = [
    'Ne partagez jamais votre PIN, votre OTP ou vos codes secrets.',
    'Vérifiez l’expéditeur : un short code (123, #150#…), pas un numéro mobile.',
    'Ne cliquez pas sur les liens suspects.',
    'En cas de doute, appelez le service client officiel vous-même.',
  ];

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        gradient: AppColors.brandGradient,
        borderRadius: BorderRadius.circular(22),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: const [
              Icon(Icons.stars_rounded, color: Colors.white),
              SizedBox(width: 10),
              Text('Les règles d’or',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 18,
                      fontWeight: FontWeight.w700)),
            ],
          ),
          const SizedBox(height: 14),
          ..._rules.map((r) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Icon(Icons.check_circle_rounded,
                        color: Colors.white, size: 18),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(r,
                          style: TextStyle(
                              color: Colors.white.withOpacity(0.95),
                              height: 1.35)),
                    ),
                  ],
                ),
              )),
        ],
      ),
    );
  }
}

class _Lesson {
  final IconData icon;
  final Color color;
  final String title;
  final String summary;
  final String body;
  _Lesson({
    required this.icon,
    required this.color,
    required this.title,
    required this.summary,
    required this.body,
  });
}

class _LessonCard extends StatelessWidget {
  final _Lesson lesson;
  const _LessonCard({required this.lesson});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.only(bottom: 12),
      child: Theme(
        data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
        child: ExpansionTile(
          shape: const Border(),
          tilePadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
          leading: Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: lesson.color.withOpacity(0.12),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(lesson.icon, color: lesson.color),
          ),
          title: Text(lesson.title,
              style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text(lesson.summary,
              style: TextStyle(color: Colors.grey.shade600, fontSize: 13)),
          children: [
            Align(
              alignment: Alignment.centerLeft,
              child: Text(lesson.body,
                  style: const TextStyle(height: 1.5, fontSize: 14.5)),
            ),
          ],
        ),
      ),
    );
  }
}

/// A tiny interactive quiz: pick real vs. fraud, get instant French feedback.
class _QuizCard extends StatefulWidget {
  const _QuizCard();
  @override
  State<_QuizCard> createState() => _QuizCardState();
}

class _QuizCardState extends State<_QuizCard> {
  static const _questions = [
    (
      'MTN: Felicitations! Vous avez gagne 500000 FCFA. Envoyez votre code PIN au 677...',
      true,
      'Un vrai gain ne demande jamais votre PIN. C’est une arnaque.'
    ),
    (
      'Votre retrait de 10000 FCFA a ete effectue. Solde: 4500 FCFA.',
      false,
      'Ceci est une notification de transaction normale — pas une fraude.'
    ),
    (
      'Cher client, votre compte sera bloque. Cliquez http://mtn-verify.tk pour eviter.',
      true,
      'Lien suspect + urgence = phishing. Ne cliquez jamais.'
    ),
  ];

  int _index = 0;
  int _score = 0;
  bool? _answered;

  void _answer(bool isFraud) {
    final correct = isFraud == _questions[_index].$2;
    setState(() {
      _answered = correct;
      if (correct) _score++;
    });
  }

  void _next() {
    if (_index < _questions.length - 1) {
      setState(() {
        _index++;
        _answered = null;
      });
    } else {
      setState(() => _index = _questions.length); // finished
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_index >= _questions.length) {
      return Card(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            children: [
              const Icon(Icons.emoji_events_rounded,
                  color: AppColors.amber, size: 44),
              const SizedBox(height: 12),
              Text('Score : $_score / ${_questions.length}',
                  style: const TextStyle(
                      fontSize: 20, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Text(
                _score == _questions.length
                    ? 'Parfait ! Vous savez repérer les arnaques.'
                    : 'Continuez à apprendre pour mieux vous protéger.',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.grey.shade600),
              ),
              const SizedBox(height: 16),
              OutlinedButton(
                onPressed: () => setState(() {
                  _index = 0;
                  _score = 0;
                  _answered = null;
                }),
                child: const Text('Recommencer'),
              ),
            ],
          ),
        ),
      );
    }

    final q = _questions[_index];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text('Question ${_index + 1} / ${_questions.length}',
                style: TextStyle(color: Colors.grey.shade500, fontSize: 12)),
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: Colors.grey.withOpacity(0.08),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text('"${q.$1}"',
                  style: const TextStyle(fontSize: 14, height: 1.4)),
            ),
            const SizedBox(height: 16),
            if (_answered == null) ...[
              const Text('Ce message est-il une fraude ?',
                  style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => _answer(true),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(48),
                        foregroundColor: AppColors.danger,
                      ),
                      child: const Text('Fraude'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => _answer(false),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size.fromHeight(48),
                        foregroundColor: AppColors.brand,
                      ),
                      child: const Text('Légitime'),
                    ),
                  ),
                ],
              ),
            ] else ...[
              Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: (_answered! ? AppColors.brandSoft : AppColors.dangerSoft),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    Icon(
                        _answered!
                            ? Icons.check_circle_rounded
                            : Icons.cancel_rounded,
                        color:
                            _answered! ? AppColors.brand : AppColors.danger),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        '${_answered! ? "Correct ! " : "Pas tout à fait. "}${q.$3}',
                        style: const TextStyle(fontSize: 13.5, height: 1.4),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: _next,
                child: Text(_index < _questions.length - 1
                    ? 'Suivant'
                    : 'Voir le score'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
