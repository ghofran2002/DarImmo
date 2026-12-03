import '../../core/api_client.dart';

class NotificationEntry {
  const NotificationEntry({
    required this.id,
    required this.title,
    required this.body,
    required this.createdAt,
    required this.isRead,
  });

  final String id;
  final String title;
  final String body;
  final DateTime? createdAt;
  final bool isRead;

  factory NotificationEntry.fromJson(Map<String, dynamic> json) {
    final id = (json['_id'] ?? json['id'])?.toString() ?? '';
    if (id.isEmpty) {
      throw const FormatException('Notification sans identifiant');
    }
    return NotificationEntry(
      id: id,
      title: json['title']?.toString() ?? 'Notification',
      body: (json['body'] ?? json['message'])?.toString() ?? '',
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? ''),
      isRead: json['read'] == true,
    );
  }
}

class NotificationService {
  final _dio = ApiClient.instance.dio;

  Future<List<NotificationEntry>> fetchAll() async {
    final response = await _dio.get('/notifications');
    final data = response.data is Map ? response.data['data'] : null;
    final notifications = data is Map ? data['notifications'] : null;
    if (notifications is! List) {
      throw const FormatException('Réponse invalide pour les notifications');
    }
    return notifications
        .whereType<Map>()
        .map(
          (item) => NotificationEntry.fromJson(Map<String, dynamic>.from(item)),
        )
        .toList();
  }

  Future<void> markRead(String id) async {
    await _dio.put('/notifications/$id/read');
  }

  Future<void> markAllRead() async {
    await _dio.put('/notifications/read-all');
  }
}
