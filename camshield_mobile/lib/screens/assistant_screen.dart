import 'package:flutter/material.dart';
import '../theme.dart';

/// On-device fraud-awareness assistant. A rule/retrieval chatbot in French —
/// fully offline, no server needed. Answers questions about scam types and
/// safety, mirroring the dashboard assistant.
class AssistantScreen extends StatefulWidget {
  const AssistantScreen({super.key});
  @override
  State<AssistantScreen> createState() => _AssistantScreenState();
}

class _Msg {
  final bool user;
  final String text;
  _Msg(this.user, this.text);
}

class _AssistantScreenState extends State<AssistantScreen> {
  final _controller = TextEditingController();
  final _scroll = ScrollController();
  final List<_Msg> _messages = [
    _Msg(false,
        'Bonjour 👋 Je suis l\'assistant CamShield. Posez-moi une question sur la fraude, ou choisissez une suggestion.'),
  ];
  bool _typing = false;

  static const _suggestions = [
    'Comment reconnaître un faux SMS MoMo ?',
    'Que faire si j\'ai donné mon PIN ?',
    'Comment éviter les arnaques ?',
    'C\'est quoi l\'arnaque du transfert par erreur ?',
  ];

  static final _kb = <List<String>, String>{
    ['momo', 'faux sms', 'reconnaît', 'reconnait', 'identifier']:
        'Pour reconnaître un faux SMS Mobile Money :\n• L\'expéditeur est un numéro mobile (6XX…) au lieu d\'un short code officiel.\n• On vous demande votre PIN ou un OTP — jamais légitime.\n• Le message crée l\'urgence (« compte bloqué »).\n• Il contient un lien inconnu.\nEn cas de doute, vérifiez votre solde via l\'application officielle.',
    ['pin', 'otp', 'code', 'donné', 'donne', 'victime']:
        'Si vous avez communiqué votre PIN ou OTP :\n1. Changez immédiatement votre code via le menu USSD de votre opérateur.\n2. Appelez le service client officiel (MTN, Orange).\n3. Vérifiez vos dernières transactions.\n4. Signalez le numéro dans CamShield pour protéger les autres.',
    ['éviter', 'eviter', 'protéger', 'proteger', 'conseil', 'règle', 'regle']:
        'Les règles d\'or :\n• Ne partagez jamais votre PIN, OTP ou codes secrets.\n• Méfiez-vous de l\'urgence et des gains « gratuits ».\n• Ne cliquez pas sur les liens suspects.\n• Vérifiez toujours l\'expéditeur.\n• En cas de doute, appelez vous-même le service client officiel.',
    ['transfert', 'erreur', 'renvoie', 'renvoyer']:
        'L\'arnaque du « transfert par erreur » : un inconnu prétend vous avoir envoyé de l\'argent par erreur et réclame un remboursement. En réalité aucun transfert n\'a eu lieu — le SMS est falsifié. Vérifiez toujours votre solde réel avant d\'agir.',
    ['gain', 'gagné', 'gagne', 'promo', 'cadeau', 'félicitation']:
        'Les faux gains : un SMS annonce que vous avez gagné de l\'argent pour vous pousser à cliquer un lien ou donner votre PIN. MTN et Orange n\'organisent jamais de tirage par SMS demandant votre code. Un vrai gain n\'exige jamais votre code secret.',
    ['agent', 'banque', 'appel']:
        'Faux agent / fausse banque : des fraudeurs se font passer pour un agent MTN/Orange ou votre banque, parfois en citant votre solde. Un vrai agent ne demande jamais votre PIN. Raccrochez et appelez le service client officiel vous-même.',
    ['camshield', 'aide', 'comment', 'marche', 'fais']:
        'CamShield analyse vos SMS et les liens pour détecter la fraude en temps réel, grâce à des modèles d\'IA entraînés sur des arnaques camerounaises. Je peux vous expliquer les types d\'arnaques et vous conseiller. Posez-moi une question !',
  };

  String _answer(String q) {
    final t = q.toLowerCase();
    for (final entry in _kb.entries) {
      if (entry.key.any(t.contains)) return entry.value;
    }
    return 'Je peux vous aider sur les arnaques (faux gains, compte bloqué, OTP, transfert par erreur, faux agent) et les conseils de sécurité. Reformulez votre question ou choisissez une suggestion.';
  }

  void _send(String text) {
    final q = text.trim();
    if (q.isEmpty) return;
    setState(() {
      _messages.add(_Msg(true, q));
      _typing = true;
      _controller.clear();
    });
    _scrollDown();
    Future.delayed(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      setState(() {
        _messages.add(_Msg(false, _answer(q)));
        _typing = false;
      });
      _scrollDown();
    });
  }

  void _scrollDown() {
    Future.delayed(const Duration(milliseconds: 80), () {
      if (_scroll.hasClients) {
        _scroll.animateTo(_scroll.position.maxScrollExtent,
            duration: const Duration(milliseconds: 250), curve: Curves.easeOut);
      }
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                gradient: AppColors.brandGradient,
                borderRadius: BorderRadius.circular(9),
              ),
              child: const Icon(Icons.auto_awesome_rounded,
                  color: Colors.white, size: 17),
            ),
            const SizedBox(width: 10),
            const Text('Assistant'),
          ],
        ),
      ),
      body: Column(
        children: [
          Expanded(
            child: ListView.builder(
              controller: _scroll,
              padding: const EdgeInsets.all(16),
              itemCount: _messages.length + (_typing ? 1 : 0),
              itemBuilder: (_, i) {
                if (i >= _messages.length) return _typingBubble();
                return _bubble(_messages[i]);
              },
            ),
          ),
          if (_messages.length <= 1)
            SizedBox(
              height: 44,
              child: ListView(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                children: _suggestions
                    .map((s) => Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ActionChip(
                            label: Text(s, style: const TextStyle(fontSize: 12)),
                            onPressed: () => _send(s),
                          ),
                        ))
                    .toList(),
              ),
            ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 6, 12, 10),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _controller,
                      onSubmitted: _send,
                      decoration: const InputDecoration(
                        hintText: 'Posez votre question…',
                        contentPadding:
                            EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  FloatingActionButton.small(
                    elevation: 0,
                    onPressed: () => _send(_controller.text),
                    child: const Icon(Icons.send_rounded),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _bubble(_Msg m) {
    return Align(
      alignment: m.user ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        constraints: BoxConstraints(
            maxWidth: MediaQuery.of(context).size.width * 0.78),
        decoration: BoxDecoration(
          color: m.user ? AppColors.brand : Theme.of(context).cardColor,
          borderRadius: BorderRadius.circular(16),
          border: m.user
              ? null
              : Border.all(color: const Color(0x14000000)),
        ),
        child: Text(
          m.text,
          style: TextStyle(
            color: m.user ? Colors.white : null,
            height: 1.4,
            fontSize: 14.5,
          ),
        ),
      ),
    );
  }

  Widget _typingBubble() {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        decoration: BoxDecoration(
          color: Theme.of(context).cardColor,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0x14000000)),
        ),
        child: const Text('…', style: TextStyle(fontWeight: FontWeight.bold)),
      ),
    );
  }
}
