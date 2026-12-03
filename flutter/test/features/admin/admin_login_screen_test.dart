import 'package:darimmo_flutter/features/auth/admin_login_screen.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('admin login requires credentials before submitting', (
    tester,
  ) async {
    await tester.pumpWidget(const MaterialApp(home: AdminLoginScreen()));

    await tester.tap(find.text('Accéder au tableau de bord'));
    await tester.pumpAndSettle();

    expect(find.text('Saisissez votre adresse e-mail'), findsOneWidget);
    expect(find.text('Saisissez votre mot de passe'), findsOneWidget);
  });
}
