import 'package:flutter/material.dart';
import '../services/api_service.dart';
import '../theme.dart';

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});
  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  late final TextEditingController _url;

  @override
  void initState() {
    super.initState();
    _url = TextEditingController(text: ApiService.instance.baseUrl);
  }

  @override
  void dispose() { _url.dispose(); super.dispose(); }

  Future<void> _save() async {
    await ApiService.instance.setBaseUrl(_url.text.trim());
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Adresse du serveur enregistrée.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Paramètres')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          const Text('Adresse du serveur (API)',
              style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15)),
          const SizedBox(height: 8),
          TextField(
            controller: _url,
            keyboardType: TextInputType.url,
            decoration: const InputDecoration(
              prefixIcon: Icon(Icons.dns_outlined),
              hintText: 'http://10.0.2.2:8000/api',
            ),
          ),
          const SizedBox(height: 16),
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppColors.brandSoft.withOpacity(0.5),
              borderRadius: BorderRadius.circular(14),
            ),
            child: const Text(
              'Émulateur Android : http://10.0.2.2:8000/api\n'
              'Téléphone réel : http://<IP-de-votre-PC>:8000/api\n'
              'Serveur déployé : https://votre-domaine/api',
              style: TextStyle(fontSize: 13, height: 1.6),
            ),
          ),
          const SizedBox(height: 24),
          FilledButton(onPressed: _save, child: const Text('Enregistrer')),
        ],
      ),
    );
  }
}
