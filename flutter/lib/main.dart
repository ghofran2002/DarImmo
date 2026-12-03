import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'core/router.dart';
import 'core/store.dart';
import 'core/theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppStore.instance.loadPreferences();
  runApp(const ProviderScope(child: DarImmoApp()));
}

class DarImmoApp extends StatelessWidget {
  const DarImmoApp({super.key});

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: AppStore.instance,
      builder: (context, _) {
        return MaterialApp.router(
          title: 'DarImmo',
          theme: buildTheme(),
          darkTheme: buildTheme(dark: true),
          themeMode: AppStore.instance.dark ? ThemeMode.dark : ThemeMode.light,
          locale: Locale(AppStore.instance.localeCode),
          supportedLocales: const [Locale('fr'), Locale('en'), Locale('ar')],
          localizationsDelegates: GlobalMaterialLocalizations.delegates,
          routerConfig: router,
          debugShowCheckedModeBanner: false,
        );
      },
    );
  }
}
