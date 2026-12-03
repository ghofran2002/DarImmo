import '../../core/api_client.dart';
import '../../core/property_images.dart';

class AdminDashboard {
  final int userCount;
  final int activeCount;
  final int pendingCount;
  final int rejectedCount;
  final List<AdminProperty> pendingProperties;

  const AdminDashboard({
    required this.userCount,
    required this.activeCount,
    required this.pendingCount,
    required this.rejectedCount,
    required this.pendingProperties,
  });

  factory AdminDashboard.fromJson(Map<String, dynamic> json) {
    final stats = Map<String, dynamic>.from(json['stats'] as Map? ?? {});
    final properties = json['pendingProperties'] as List? ?? [];
    return AdminDashboard(
      userCount: (stats['userCount'] as num?)?.toInt() ?? 0,
      activeCount: (stats['activeCount'] as num?)?.toInt() ?? 0,
      pendingCount: (stats['pendingCount'] as num?)?.toInt() ?? 0,
      rejectedCount: (stats['rejectedCount'] as num?)?.toInt() ?? 0,
      pendingProperties: properties
          .whereType<Map>()
          .map(
            (property) =>
                AdminProperty.fromJson(Map<String, dynamic>.from(property)),
          )
          .toList(),
    );
  }
}

class AdminProperty {
  final String id;
  final String title;
  final String author;
  final String status;
  final String? imageUrl;

  const AdminProperty({
    required this.id,
    required this.title,
    required this.author,
    required this.status,
    required this.imageUrl,
  });

  factory AdminProperty.fromJson(Map<String, dynamic> json) {
    final owner = json['owner'];
    final ownerName = owner is Map
        ? owner['name']?.toString()
        : owner?.toString();
    final images = propertyImageUrls(json);
    final primaryImage =
        normalizePropertyImageUrl(json['image']) ??
        normalizePropertyImageUrl(json['imageUrl']) ??
        normalizePropertyImageUrl(json['image_url']) ??
        normalizePropertyImageUrl(json['thumbnail']) ??
        (images.isEmpty ? null : images.first);

    return AdminProperty(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      title: json['title']?.toString() ?? '',
      author: [
        if (ownerName != null && ownerName.isNotEmpty) ownerName,
        if (json['address']?.toString().isNotEmpty == true)
          json['address'].toString(),
        if (json['city']?.toString().isNotEmpty == true)
          json['city'].toString(),
      ].join(' · '),
      status: json['status']?.toString() ?? 'pending',
      imageUrl: primaryImage,
    );
  }
}

class AdminUser {
  final String id;
  final String name;
  final String email;
  final String phone;
  final String role;
  final String? avatar;
  final bool isBlocked;
  final DateTime? createdAt;
  final int propertyCount;
  final int favoriteCount;

  const AdminUser({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.role,
    required this.avatar,
    required this.isBlocked,
    required this.createdAt,
    this.propertyCount = 0,
    this.favoriteCount = 0,
  });

  factory AdminUser.fromJson(
    Map<String, dynamic> json, {
    Map<String, dynamic>? stats,
  }) {
    return AdminUser(
      id: json['id']?.toString() ?? json['_id']?.toString() ?? '',
      name: json['name']?.toString() ?? '',
      email: json['email']?.toString() ?? '',
      phone: json['phone']?.toString() ?? '',
      role: json['role']?.toString() ?? 'user',
      avatar: json['avatar']?.toString(),
      isBlocked: json['isBlocked'] == true,
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? ''),
      propertyCount: (stats?['propertyCount'] as num?)?.toInt() ?? 0,
      favoriteCount: (stats?['favoriteCount'] as num?)?.toInt() ?? 0,
    );
  }
}

class AdminUserService {
  final _dio = ApiClient.instance.dio;

  Future<AdminDashboard> fetchDashboard() async {
    final response = await _dio.get('/admin/dashboard');
    return AdminDashboard.fromJson(
      Map<String, dynamic>.from(response.data['data'] as Map),
    );
  }

  Future<List<AdminProperty>> fetchProperties({String? status}) async {
    final response = await _dio.get(
      '/admin/properties',
      queryParameters: status == null ? null : {'status': status},
    );
    final properties = response.data['data']['properties'] as List? ?? [];
    return properties
        .whereType<Map>()
        .map(
          (property) =>
              AdminProperty.fromJson(Map<String, dynamic>.from(property)),
        )
        .toList();
  }

  Future<void> setPropertyStatus(String id, {required bool approved}) async {
    final action = approved ? 'approve' : 'reject';
    await _dio.put('/admin/properties/$id/$action');
  }

  Future<List<AdminUser>> fetchUsers() async {
    final response = await _dio.get('/admin/users');
    final users = response.data['data']['users'] as List? ?? [];
    return users
        .whereType<Map>()
        .map((user) => AdminUser.fromJson(Map<String, dynamic>.from(user)))
        .toList();
  }

  Future<AdminUser> fetchUser(String id) async {
    final response = await _dio.get('/admin/users/$id');
    final data = response.data['data'];
    return AdminUser.fromJson(
      Map<String, dynamic>.from(data['user'] as Map),
      stats: Map<String, dynamic>.from(data['stats'] as Map? ?? {}),
    );
  }

  Future<AdminUser> setBlocked(String id, bool blocked) async {
    final response = await _dio.put(
      '/admin/users/$id/block',
      data: {'blocked': blocked},
    );
    return AdminUser.fromJson(
      Map<String, dynamic>.from(response.data['data']['user'] as Map),
    );
  }

  Future<void> deleteUser(String id) async {
    await _dio.delete('/admin/users/$id');
  }
}
