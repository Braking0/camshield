import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'theme.dart';
import 'services/api_service.dart';
import 'services/notification_service.dart';
import 'providers/auth_provider.dart';
import 'providers/monitor_provider.dart';
import 'providers/theme_provider.dart';
import 'screens/onboarding_screen.dart';
import 'screens/login_screen.dart';
import 'screens/home_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await ApiService.instance.init();
  await NotificationService.instance.init();

  final themeProvider = ThemeProvider();
  await themeProvider.load();
  final onboarded = await OnboardingScreen.seen();

  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()),
        ChangeNotifierProvider(create: (_) => MonitorProvider()),
        ChangeNotifierProvider.value(value: themeProvider),
      ],
      child: CamShieldApp(onboarded: onboarded),
    ),
  );
}

class CamShieldApp extends StatelessWidget {
  final bool onboarded;
  const CamShieldApp({required this.onboarded, super.key});

  @override
  Widget build(BuildContext context) {
    final theme = context.watch<ThemeProvider>();
    final loggedIn = ApiService.instance.isLoggedIn;

    return MaterialApp(
      title: 'CamShield',
      debugShowCheckedModeBanner: false,
      theme: buildLightTheme(),
      darkTheme: buildDarkTheme(),
      themeMode: theme.mode,
      home: !onboarded
          ? const OnboardingScreen()
          : (loggedIn ? const HomeScreen() : const LoginScreen()),
    );
  }
}
