import 'dart:convert';
import 'dart:typed_data';

import 'package:darimmo_flutter/features/auth/auth_service.dart';
import 'package:darimmo_flutter/features/auth/forgot_password_screen.dart';
import 'package:darimmo_flutter/features/auth/login_screen.dart';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';

void main() {
  testWidgets('login forgot-password button opens the reset screen', (
    tester,
  ) async {
    final router = GoRouter(
      initialLocation: '/login',
      routes: [
        GoRoute(path: '/login', builder: (_, _) => const LoginScreen()),
        GoRoute(
          path: '/mot-de-passe-oublie',
          builder: (_, state) => ForgotPasswordScreen(
            initialEmail: state.extra is String ? state.extra! as String : '',
          ),
        ),
      ],
    );
    addTearDown(router.dispose);

    await tester.pumpWidget(MaterialApp.router(routerConfig: router));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.byType(TextFormField).first,
      'user@example.com',
    );
    await tester.ensureVisible(find.text('Mot de passe oublié ?'));
    await tester.tap(find.text('Mot de passe oublié ?'));
    await tester.pumpAndSettle();

    expect(find.text('Mot de passe oublié'), findsOneWidget);
    expect(find.text('Réinitialisez votre mot de passe'), findsOneWidget);
    expect(find.byKey(const Key('reset-submit')), findsOneWidget);
    final emailField = tester.widget<TextFormField>(
      find.byKey(const Key('reset-email')),
    );
    expect(emailField.controller?.text, 'user@example.com');
  });

  testWidgets('requests an OTP and completes the password reset flow', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);

    final adapter = _ResetFlowAdapter([
      {'success': true, 'data': {}},
      {
        'success': true,
        'data': {'resetToken': 'test-reset-token'},
      },
      {'success': true, 'data': {}},
    ]);
    final dio = Dio(BaseOptions(baseUrl: 'https://example.test/api'))
      ..httpClientAdapter = adapter;
    final service = AuthService(dio: dio, clearToken: () async {});

    await tester.pumpWidget(
      MaterialApp(
        home: ForgotPasswordScreen(
          initialEmail: ' User@Example.com ',
          authService: service,
        ),
      ),
    );

    await tester.tap(find.byKey(const Key('reset-submit')));
    await tester.pumpAndSettle();
    expect(find.byKey(const Key('reset-code')), findsOneWidget);

    await tester.enterText(find.byKey(const Key('reset-code')), '123456');
    await tester.enterText(
      find.byKey(const Key('reset-new-password')),
      'NewPassword2',
    );
    await tester.enterText(
      find.byKey(const Key('reset-confirm-password')),
      'NewPassword2',
    );
    await tester.tap(find.byKey(const Key('reset-submit')));
    await tester.pumpAndSettle();

    expect(find.text('Mot de passe modifié'), findsOneWidget);
    expect(adapter.requests, hasLength(3));
    expect(adapter.requests[0].path, '/auth/forgot-password');
    expect(adapter.requests[0].data, {'email': 'User@Example.com'});
    expect(adapter.requests[1].path, '/auth/verify-reset-code');
    expect(adapter.requests[1].data, {
      'email': 'User@Example.com',
      'code': '123456',
    });
    expect(adapter.requests[2].path, '/auth/reset-password');
    expect(adapter.requests[2].data, {
      'email': 'User@Example.com',
      'resetToken': 'test-reset-token',
      'newPassword': 'NewPassword2',
    });
  });
}

class _ResetFlowAdapter implements HttpClientAdapter {
  _ResetFlowAdapter(this.responses);

  final List<Map<String, dynamic>> responses;
  final requests = <RequestOptions>[];
  var _responseIndex = 0;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(options);
    final response = responses[_responseIndex++];
    return ResponseBody.fromString(
      jsonEncode(response),
      200,
      headers: {
        Headers.contentTypeHeader: ['application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}
