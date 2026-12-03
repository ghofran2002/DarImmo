import 'package:darimmo_flutter/core/widgets/property_image.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows the placeholder for empty and malformed image URLs', (
    tester,
  ) async {
    for (final url in [null, '', 'not a URL']) {
      await tester.pumpWidget(
        MaterialApp(
          home: PropertyImage(
            url: url,
            placeholder: const Text('Image indisponible'),
          ),
        ),
      );

      expect(find.text('Image indisponible'), findsOneWidget);
    }
  });
}
