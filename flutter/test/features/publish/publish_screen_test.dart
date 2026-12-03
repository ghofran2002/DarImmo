import 'package:darimmo_flutter/features/publish/publish_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets(
    'publishing flow supports five steps, free locations, and recap edits',
    (tester) async {
      tester.view.physicalSize = const Size(360, 640);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      await tester.pumpWidget(const MaterialApp(home: PublishScreen()));

      await tester.tap(find.text('Vente'));
      await tester.tap(find.text('Continuer'));
      await tester.pumpAndSettle();
      expect(find.text('ÉTAPE 2 SUR 5'), findsOneWidget);

      await tester.tap(find.text('Appartement'));
      await _enterText(tester, 'publish-title', 'Maison en ville');
      await _enterText(tester, 'publish-price', '250000');
      await _enterText(tester, 'publish-surface', '120');
      await _enterText(
        tester,
        'publish-description',
        'Appartement lumineux proche des commerces.',
      );
      await tester.tap(find.text('Continuer'));
      await tester.pumpAndSettle();
      expect(find.text('ÉTAPE 3 SUR 5'), findsOneWidget);

      await _enterText(tester, 'location-address', 'Rue de la Liberté');
      final locationField = _field('property-location-field');
      await tester.tap(find.text('Continuer'));
      await tester.pump();
      expect(find.text('Indiquez une ville ou une adresse'), findsOneWidget);
      expect(locationField, findsOneWidget);

      await tester.enterText(locationField, 'Ras Jebel');
      await tester.tap(find.text('Continuer'));
      await tester.pumpAndSettle();
      expect(find.text('ÉTAPE 4 SUR 5'), findsOneWidget);
      expect(find.text('Caméra'), findsOneWidget);
      expect(find.text('Galerie'), findsOneWidget);

      await tester.tap(find.text('Continuer'));
      await tester.pumpAndSettle();
      expect(find.text('ÉTAPE 5 SUR 5'), findsOneWidget);
      expect(find.text('Rue de la Liberté, Ras Jebel'), findsNWidgets(2));
      expect(find.text('Publier mon annonce'), findsOneWidget);

      final editLocation = find.text('Modifier').at(2);
      await tester.ensureVisible(editLocation);
      await tester.tap(editLocation);
      await tester.pumpAndSettle();
      expect(find.text('ÉTAPE 3 SUR 5'), findsOneWidget);
      expect(
        tester.widget<TextFormField>(locationField).controller!.text,
        'Ras Jebel',
      );
      expect(tester.takeException(), isNull);
    },
  );
}

Finder _field(String key) => find.descendant(
  of: find.byKey(ValueKey(key)),
  matching: find.byType(TextFormField),
);

Future<void> _enterText(WidgetTester tester, String key, String value) async {
  final field = _field(key);
  await tester.ensureVisible(field);
  await tester.enterText(field, value);
}
