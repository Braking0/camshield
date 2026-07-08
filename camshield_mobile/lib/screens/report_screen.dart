import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme.dart';

class ReportScreen extends StatefulWidget {
  final String prefillContent;
  final String prefillType;
  const ReportScreen({
    this.prefillContent = '',
    this.prefillType = 'sms',
    super.key,
  });

  @override
  State<ReportScreen> createState() => _ReportScreenState();
}

class _ReportScreenState extends State<ReportScreen> {
  late String _type;
  late final TextEditingController _content;
  String? _region;
  String? _category;
  bool _sending = false;

  static const _types = {
    'sms': 'SMS',
    'url': 'Lien / Site',
    'phone': 'Numéro',
    'other': 'Autre',
  };

  static const _regions = {
    'adamawa': 'Adamaoua',
    'centre': 'Centre',
    'east': 'Est',
    'far_north': 'Extrême-Nord',
    'littoral': 'Littoral',
    'north': 'Nord',
    'northwest': 'Nord-Ouest',
    'south': 'Sud',
    'southwest': 'Sud-Ouest',
    'west': 'Ouest',
  };

  static const _categories = {
    'fake_promo': 'Faux gain / promo',
    'account_block': 'Compte bloqué',
    'transfer_error': 'Transfert par erreur',
    'fake_agent': 'Faux agent / banque',
    'fake_otp': 'Demande d’OTP',
    'generic_fraud': 'Autre fraude',
  };

  @override
  void initState() {
    super.initState();
    _type = widget.prefillType;
    _content = TextEditingController(text: widget.prefillContent);
  }

  @override
  void dispose() {
    _content.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_content.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Veuillez décrire la fraude.')),
      );
      return;
    }
    setState(() => _sending = true);
    try {
      await ApiService.instance.submitReport(
        type: _type,
        content: _content.text.trim(),
        category: _category ?? '',
        region: _region ?? '',
      );
      if (!mounted) return;
      showDialog(
        context: context,
        builder: (_) => AlertDialog(
          shape:
              RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Container(
                width: 60,
                height: 60,
                decoration: const BoxDecoration(
                    color: AppColors.brandSoft, shape: BoxShape.circle),
                child: const Icon(Icons.check_rounded,
                    color: AppColors.brand, size: 34),
              ),
              const SizedBox(height: 16),
              const Text('Signalement envoyé',
                  style:
                      TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Text('Merci ! Un analyste examinera votre signalement.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.grey.shade600)),
            ],
          ),
          actions: [
            FilledButton(
              onPressed: () {
                Navigator.pop(context);
                Navigator.pop(context);
              },
              child: const Text('OK'),
            ),
          ],
        ),
      );
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Envoi impossible. Réessayez.')),
        );
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Signaler une fraude')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          _label('Type'),
          Wrap(
            spacing: 8,
            children: _types.entries.map((e) {
              final sel = _type == e.key;
              return ChoiceChip(
                label: Text(e.value),
                selected: sel,
                onSelected: (_) => setState(() => _type = e.key),
                selectedColor: AppColors.brandSoft,
              );
            }).toList(),
          ),
          const SizedBox(height: 20),
          _label('Contenu'),
          TextField(
            controller: _content,
            maxLines: 4,
            decoration: const InputDecoration(
              hintText: 'Collez le message, le lien ou décrivez la fraude…',
            ),
          ),
          const SizedBox(height: 20),
          _label('Catégorie (optionnel)'),
          DropdownButtonFormField<String>(
            value: _category,
            isExpanded: true,
            hint: const Text('Sélectionner…'),
            items: _categories.entries
                .map((e) =>
                    DropdownMenuItem(value: e.key, child: Text(e.value)))
                .toList(),
            onChanged: (v) => setState(() => _category = v),
          ),
          const SizedBox(height: 20),
          _label('Région (optionnel)'),
          DropdownButtonFormField<String>(
            value: _region,
            isExpanded: true,
            hint: const Text('Sélectionner…'),
            items: _regions.entries
                .map((e) =>
                    DropdownMenuItem(value: e.key, child: Text(e.value)))
                .toList(),
            onChanged: (v) => setState(() => _region = v),
          ),
          const SizedBox(height: 28),
          FilledButton.icon(
            onPressed: _sending ? null : _submit,
            icon: _sending
                ? const SizedBox(
                    height: 20,
                    width: 20,
                    child: CircularProgressIndicator(
                        strokeWidth: 2, color: Colors.white))
                : const Icon(Icons.send_rounded),
            label: Text(_sending ? 'Envoi…' : 'Envoyer le signalement'),
          ),
        ],
      ),
    );
  }

  Widget _label(String t) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Text(t,
            style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
      );
}
