import '../../core/api_client.dart';

class ConversationItem {
  final String userId;
  final String name;
  final String email;
  final String avatar;
  final String content;
  final DateTime? updatedAt;

  ConversationItem({
    required this.userId,
    required this.name,
    required this.email,
    required this.avatar,
    required this.content,
    this.updatedAt,
  });

  factory ConversationItem.fromJson(Map<String, dynamic> json) {
    final user = json['user'] is Map
        ? Map<String, dynamic>.from(json['user'] as Map)
        : <String, dynamic>{};
    final last = json['lastMessage'] is Map
        ? Map<String, dynamic>.from(json['lastMessage'] as Map)
        : <String, dynamic>{};
    final name = user['name']?.toString() ?? 'Utilisateur';
    final initials = name.trim().split(RegExp(r'\s+')).take(2).map((part) {
      return part.isEmpty ? '' : part.substring(0, 1).toUpperCase();
    }).join();
    return ConversationItem(
      userId: (user['_id'] ?? json['_id'])?.toString() ?? '',
      name: name,
      email: user['email']?.toString() ?? '',
      avatar: initials.isEmpty ? '?' : initials,
      content: last['content']?.toString() ?? '',
      updatedAt: DateTime.tryParse(last['createdAt']?.toString() ?? ''),
    );
  }
}

class ChatMessageItem {
  final String id;
  final String senderId;
  final String content;
  final DateTime? createdAt;

  ChatMessageItem({
    required this.id,
    required this.senderId,
    required this.content,
    this.createdAt,
  });

  factory ChatMessageItem.fromJson(
    Map<String, dynamic> json,
    String currentUserId,
  ) {
    final sender = json['sender'];
    String senderId = '';
    if (sender is Map) {
      senderId = sender['_id']?.toString() ?? '';
    } else if (sender != null) {
      senderId = sender.toString();
    }
    return ChatMessageItem(
      id: json['_id']?.toString() ?? '',
      senderId: senderId.isEmpty ? currentUserId : senderId,
      content: json['content']?.toString() ?? '',
      createdAt: DateTime.tryParse(json['createdAt']?.toString() ?? ''),
    );
  }
}

class MessageService {
  final _dio = ApiClient.instance.dio;

  Future<List<ConversationItem>> fetchConversations() async {
    final res = await _dio.get('/messages');
    final data = res.data['data']['conversations'] as List? ?? [];
    return data
        .whereType<Map>()
        .map(
          (item) => ConversationItem.fromJson(Map<String, dynamic>.from(item)),
        )
        .where((item) => item.userId.isNotEmpty)
        .toList();
  }

  Future<int> fetchUnreadCount() async {
    final res = await _dio.get('/messages/unread-count');
    final data = res.data is Map ? res.data['data'] : null;
    final count = data is Map ? data['unreadCount'] : null;
    if (count is num) return count.toInt();
    throw const FormatException(
      'Réponse invalide pour le compteur des messages',
    );
  }

  Future<List<ChatMessageItem>> fetchMessages({required String userId}) async {
    final res = await _dio.get('/messages/$userId');
    final data = res.data['data']['messages'] as List? ?? [];
    final current = await _dio.get('/auth/me');
    final currentUserId = current.data['data']['user']['id']?.toString() ?? '';
    return data
        .whereType<Map>()
        .map(
          (item) => ChatMessageItem.fromJson(
            Map<String, dynamic>.from(item),
            currentUserId,
          ),
        )
        .toList();
  }

  Future<void> sendMessage({
    required String receiverId,
    required String content,
    String? propertyId,
  }) async {
    final data = {'receiver': receiverId, 'content': content};
    if (propertyId != null) data['property'] = propertyId;
    await _dio.post('/messages', data: data);
  }
}
