import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/auth_provider.dart';
import '../theme.dart';
import '../widgets/common.dart';
import 'home_screen.dart';
import 'settings_screen.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});
  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _user = TextEditingController();
  final _pass = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  bool _register = false;

  @override
  void dispose() {
    _user.dispose(); _pass.dispose(); _email.dispose(); _phone.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final auth = context.read<AuthProvider>();
    final ok = _register
        ? await auth.register(_user.text, _pass.text, _email.text, _phone.text)
        : await auth.login(_user.text, _pass.text);
    if (!mounted) return;
    if (ok) Navigator.pushReplacement(context, fadeRoute(const HomeScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    return Scaffold(
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const SizedBox(height: 28),
              Center(
                child: Container(
                  width: 72, height: 72,
                  decoration: BoxDecoration(
                    gradient: AppColors.brandGradient,
                    borderRadius: BorderRadius.circular(22),
                  ),
                  child: const Icon(Icons.shield_rounded,
                      color: Colors.white, size: 38),
                ),
              ),
              const SizedBox(height: 18),
              const Center(
                child: Text('CamShield',
                    style: TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
              ),
              const SizedBox(height: 4),
              Center(
                child: Text(
                  _register
                      ? 'Créez votre compte de protection'
                      : 'Votre bouclier contre la fraude',
                  style: TextStyle(color: Colors.grey.shade600),
                ),
              ),
              const SizedBox(height: 34),
              TextField(
                controller: _user,
                decoration: const InputDecoration(
                    labelText: 'Nom d’utilisateur',
                    prefixIcon: Icon(Icons.person_outline)),
              ),
              const SizedBox(height: 14),
              if (_register) ...[
                TextField(
                  controller: _email,
                  keyboardType: TextInputType.emailAddress,
                  decoration: const InputDecoration(
                      labelText: 'Email', prefixIcon: Icon(Icons.mail_outline)),
                ),
                const SizedBox(height: 14),
                TextField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  decoration: const InputDecoration(
                      labelText: 'Téléphone',
                      prefixIcon: Icon(Icons.phone_outlined)),
                ),
                const SizedBox(height: 14),
              ],
              TextField(
                controller: _pass,
                obscureText: true,
                decoration: const InputDecoration(
                    labelText: 'Mot de passe',
                    prefixIcon: Icon(Icons.lock_outline)),
              ),
              if (auth.error != null) ...[
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: AppColors.dangerSoft,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Text(auth.error!,
                      style: const TextStyle(color: AppColors.danger)),
                ),
              ],
              const SizedBox(height: 22),
              FilledButton(
                onPressed: auth.busy ? null : _submit,
                child: auth.busy
                    ? const SizedBox(
                        height: 22, width: 22,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white))
                    : Text(_register ? 'S’inscrire' : 'Se connecter'),
              ),
              const SizedBox(height: 8),
              TextButton(
                onPressed: () => setState(() => _register = !_register),
                child: Text(_register
                    ? 'J’ai déjà un compte'
                    : 'Créer un nouveau compte'),
              ),
              TextButton.icon(
                onPressed: () =>
                    Navigator.push(context, fadeRoute(const SettingsScreen())),
                icon: const Icon(Icons.settings_outlined, size: 18),
                label: const Text('Configurer le serveur'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
