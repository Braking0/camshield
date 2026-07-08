# CamShield — Mobile (Flutter / Android)

Citizen app: real-time SMS fraud monitoring, manual scan, fraud reporting, and a
French fraud-awareness module with a quiz. Talks to the CamShield Django API.

**This rebuild ships the Gradle JVM fix pre-applied**, so you should not hit the
`another_telephony` "Inconsistent JVM Target" error again.

## Apply into a fresh project shell
The zip holds the Dart source + the Android config files that need fixes. Flutter
generates the rest (Gradle wrapper, MainActivity, etc.), so:

```bash
# 1. generate the shell (matches your Flutter/toolchain versions)
flutter create --org com.camshield --project-name camshield_mobile camshield_mobile
cd camshield_mobile

# 2. overwrite with the files from this zip:
#    - lib/                         (all Dart)
#    - pubspec.yaml
#    - android/build.gradle.kts             (project-level — the JVM fix)
#    - android/app/build.gradle.kts         (Java/Kotlin 21, minSdk 23)
#    - android/gradle.properties            (AndroidX + heap)
#    - android/app/src/main/AndroidManifest.xml  (permissions)

# 3. build & run on your connected phone
flutter pub get
flutter clean
flutter run
```

## The JVM fix (already in android/build.gradle.kts)
Plugins declare mismatched JVM levels (another_telephony pins Kotlin to 1.8,
others use 17). The project-level Gradle file forces **both** Java (via
`jvmToolchain(21)`) and Kotlin (via a `KotlinCompile` task override) to **21**
for every plugin, so each module is internally consistent. 21 matches Android
Studio's bundled JDK.

If Gradle ever grabs your **system JDK 25** (early-access) and fails, uncomment
the last line of `android/gradle.properties`:
```properties
org.gradle.java.home=/opt/android-studio/jbr
```

## Point the app at your backend
App → **Configurer le serveur** (or Settings):
- Emulator: `http://10.0.2.2:8000/api`
- Real phone: `http://<your-PC-LAN-IP>:8000/api` (same Wi-Fi; find IP with `ip addr`)
- Deployed: `https://your-domain/api`

## Features
- **Onboarding** — 3-page intro priming SMS permission.
- **Live monitoring** — toggle protection; incoming SMS are auto-scanned, fraud
  raises a French notification and lands in recent detections.
- **Home** — animated protection shield (pulses when active), animated stat
  counters, a 7-day threats mini-chart, quick actions.
- **Result sheet** — animated circular risk gauge, verdict, detected signs,
  French explanation, one-tap report.
- **Manual scan** — SMS or URL.
- **Report** — French form (type chips, category/region dropdowns).
- **Learn** — five scam lessons, golden rules, and an interactive quiz.
- **History**, **Settings**, **dark mode**.

## Scope notes
- SMS permissions (`RECEIVE_SMS`/`READ_SMS`) mean this is a **sideloaded APK**
  for the demo — fine for a final-year project, not Play-Store distributable.
- "Push" = on-device local notifications from the monitor. Server-pushed FCM is
  a future extension.
- Monitoring runs while the app is foreground/backgrounded. All telephony
  specifics are isolated in `lib/services/sms_service.dart`.

> Built targeting a stable Flutter; your toolchain is newer. If `pub get` flags a
> version conflict, run `flutter pub upgrade`. The `CardTheme`→`CardThemeData`
> rename this Flutter requires is already applied in `lib/theme.dart`.
