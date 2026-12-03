import 'package:dio/dio.dart';

import '../../core/api_client.dart';
import '../../core/store.dart';

class AuthException implements Exception {
  final String message;
  AuthException(this.message);
}

class AuthUser {
  final String id;
  final String name;
  final String email;
  final String phone;
  final String role; // 'user', 'agent' or 'admin'
  final String address;
  final String city;
  final String about;
  final String? avatar;

  AuthUser({
    required this.id,
    required this.name,
    required this.email,
    this.phone = '',
    required this.role,
    this.address = '',
    this.city = '',
    this.about = '',
    this.avatar,
  });

  factory AuthUser.fromJson(Map<String, dynamic> j) => AuthUser(
    id: j['id'] as String,
    name: j['name'] as String,
    email: j['email'] as String,
    phone: j['phone']?.toString() ?? '',
    role: (j['role'] ?? 'user') as String,
    address: j['address']?.toString() ?? '',
    city: j['city']?.toString() ?? '',
    about: j['about']?.toString() ?? '',
    avatar: j['avatar']?.toString(),
  );
}

class AuthService {
  AuthService({Dio? dio, Future<void> Function()? clearToken})
    : _dio = dio ?? ApiClient.instance.dio,
      _clearToken = clearToken ?? ApiClient.instance.clearToken;

  final _api = ApiClient.instance;
  final Dio _dio;
  final Future<void> Function() _clearToken;

  Future<AuthUser> login(String email, String password) async {
    final res = await _api.dio.post(
      '/auth/login',
      data: {'email': email, 'password': password},
    );
    final data = res.data['data'];
    await _api.saveToken(data['token'] as String);
    final user = AuthUser.fromJson(data['user'] as Map<String, dynamic>);
    AppStore.instance.setAuthenticatedUser(
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    );
    return user;
  }

  /// A client can never enter through the client form with an admin account.
  Future<AuthUser> loginClient(String email, String password) async {
    final u = await login(email, password);
    if (u.role == 'admin') {
      await logout();
      throw AuthException(
        'Ce compte est administrateur. Utilisez « Espace admin ».',
      );
    }
    return u;
  }

  /// Only admin accounts can enter through the admin form.
  Future<AuthUser> loginAdmin(String email, String password) async {
    final u = await login(email, password);
    if (u.role != 'admin') {
      await logout();
      throw AuthException('Accès réservé aux administrateurs.');
    }
    return u;
  }

  Future<AuthUser> register(
    String name,
    String email,
    String password,
    String phone,
  ) async {
    final res = await _api.dio.post(
      '/auth/register',
      data: {
        'name': name,
        'email': email,
        'password': password,
        if (phone.isNotEmpty) 'phone': phone,
      },
    );
    final data = res.data['data'];
    await _api.saveToken(data['token'] as String);
    final user = AuthUser.fromJson(data['user'] as Map<String, dynamic>);
    AppStore.instance.setAuthenticatedUser(
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
    );
    return user;
  }

  Future<AuthUser> getProfile() async {
    final res = await _api.dio.get('/auth/me');
    return AuthUser.fromJson(res.data['data']['user'] as Map<String, dynamic>);
  }

  Future<AuthUser> updateProfile({
    required String name,
    String? phone,
    String? address,
    String? city,
    String? about,
    String? avatar,
  }) async {
    final data = <String, dynamic>{'name': name};
    if (phone != null) data['phone'] = phone;
    if (address != null) data['address'] = address;
    if (city != null) data['city'] = city;
    if (about != null) data['about'] = about;
    if (avatar != null) data['avatar'] = avatar;
    final res = await _api.dio.put('/users/profile', data: data);
    return AuthUser.fromJson(res.data['data']['user'] as Map<String, dynamic>);
  }

  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    final res = await _api.dio.put(
      '/users/password',
      data: {'currentPassword': currentPassword, 'newPassword': newPassword},
    );
    await _api.saveToken(res.data['data']['token'] as String);
  }

  Future<void> requestPasswordReset(String email) async {
    await _dio.post('/auth/forgot-password', data: {'email': email.trim()});
  }

  Future<void> resetForgottenPassword({
    required String email,
    required String code,
    required String newPassword,
  }) async {
    final normalizedEmail = email.trim();
    final verification = await _dio.post(
      '/auth/verify-reset-code',
      data: {'email': normalizedEmail, 'code': code.trim()},
    );
    final responseData = verification.data;
    final data = responseData is Map ? responseData['data'] : null;
    final resetToken = data is Map ? data['resetToken'] : null;
    if (resetToken is! String || resetToken.isEmpty) {
      throw AuthException(
        'Le serveur n’a pas confirmé le code de réinitialisation.',
      );
    }

    await _dio.post(
      '/auth/reset-password',
      data: {
        'email': normalizedEmail,
        'resetToken': resetToken,
        'newPassword': newPassword,
      },
    );
    await _clearToken();
  }

  Future<void> logout() => _api.clearToken();
}
