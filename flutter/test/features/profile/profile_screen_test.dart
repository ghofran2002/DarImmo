import 'package:darimmo_flutter/core/theme.dart';
import 'package:darimmo_flutter/features/profile/edit_profile_screen.dart';
import 'package:darimmo_flutter/features/profile/profile_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('profile editor stays usable on a compact screen', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(400, 480);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    await tester.pumpWidget(
      MaterialApp(
        locale: const Locale('fr'),
        theme: buildTheme(),
        home: const ProfileScreen(),
      ),
    );
    await tester.pump(const Duration(milliseconds: 500));

    await tester.tap(find.text('Edit profile').first);
    await tester.pumpAndSettle();

    expect(find.byType(EditProfileScreen), findsOneWidget);
    expect(find.text('Modifier mon profil'), findsOneWidget);
    final scrollable = find
        .descendant(
          of: find.byType(EditProfileScreen),
          matching: find.byType(Scrollable),
        )
        .first;
    await tester.scrollUntilVisible(
      find.text('Nom complet'),
      120,
      scrollable: scrollable,
    );
    expect(find.text('Nom complet'), findsOneWidget);
    await tester.scrollUntilVisible(
      find.text('Numéro de téléphone'),
      120,
      scrollable: scrollable,
    );
    expect(find.text('Numéro de téléphone'), findsOneWidget);
    expect(find.text('Enregistrer les modifications'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
