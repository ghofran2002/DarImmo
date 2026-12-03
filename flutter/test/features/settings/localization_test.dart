import 'package:darimmo_flutter/core/app_localizations.dart';
import 'package:darimmo_flutter/core/store.dart';
import 'package:darimmo_flutter/core/widgets/app_bottom_nav.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Arabic locale translates navigation and uses RTL', (
    tester,
  ) async {
    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('ar'),
        supportedLocales: const [Locale('fr'), Locale('en'), Locale('ar')],
        localizationsDelegates: GlobalMaterialLocalizations.delegates,
        home: Builder(
          builder: (context) =>
              Scaffold(body: Text(appText(context, 'Messages'))),
        ),
      ),
    );

    expect(find.text('الرسائل'), findsOneWidget);
    expect(
      Directionality.of(tester.element(find.text('الرسائل'))),
      TextDirection.rtl,
    );
  });

  testWidgets('messages navigation shows the actual unread count', (
    tester,
  ) async {
    final store = AppStore.instance;
    store.unreadMessageCount = 12;
    addTearDown(() => store.unreadMessageCount = 0);

    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(bottomNavigationBar: AppBottomNav(index: 3)),
      ),
    );

    expect(find.text('12'), findsOneWidget);
    store.unreadMessageCount = 0;
    store.notifyListeners();
    await tester.pump();
    expect(find.text('12'), findsNothing);

    store.unreadMessageCount = 12;
    store.notifyListeners();
    await tester.pump();
    expect(find.text('12'), findsOneWidget);
  });
}
