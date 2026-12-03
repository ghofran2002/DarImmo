import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/api_client.dart';
import '../../core/app_localizations.dart';
import '../../core/store.dart';
import '../../core/theme.dart';
import '../auth/auth_service.dart';
import 'message_service.dart';

class ChatScreen extends StatefulWidget {
  final String conversationId;
  final String? propertyId;
  final String? peerName;

  const ChatScreen({
    super.key,
    required this.conversationId,
    this.propertyId,
    this.peerName,
  });

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final _controller = TextEditingController();
  final _scrollController = ScrollController();
  final _service = MessageService();
  List<ChatMessageItem> _messages = [];
  String _currentUserId = '';
  late String _peerName = widget.peerName ?? 'Utilisateur';
  bool _loading = true;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _controller.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final conversations = await _service.fetchConversations();
      AppStore.instance.setConversationCount(conversations.length);
      ConversationItem? conversation;
      for (final item in conversations) {
        if (item.userId == widget.conversationId) {
          conversation = item;
          break;
        }
      }
      final messages = await _service.fetchMessages(
        userId: widget.conversationId,
      );
      await AppStore.instance.refreshUnreadMessageCount();
      final currentUser = await AuthService().getProfile();
      if (!mounted) return;
      setState(() {
        _messages = messages;
        _peerName = conversation?.name ?? widget.peerName ?? 'Utilisateur';
        _currentUserId = currentUser.id;
        _loading = false;
      });
      if (messages.isNotEmpty) {
        WidgetsBinding.instance.addPostFrameCallback((_) {
          if (_scrollController.hasClients) {
            _scrollController.jumpTo(
              _scrollController.position.maxScrollExtent,
            );
          }
        });
      }
    } catch (error) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(apiError(error))));
    }
  }

  Future<void> _send() async {
    final text = _controller.text.trim();
    if (text.isEmpty || _sending) return;
    setState(() => _sending = true);
    try {
      await _service.sendMessage(
        receiverId: widget.conversationId,
        content: text,
        propertyId: widget.propertyId,
      );
      _controller.clear();
      await _load();
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(apiError(error))));
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  String get _initials {
    final parts = _peerName.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty) return '?';
    return parts.take(2).map((part) {
      return part.isEmpty ? '' : part.substring(0, 1).toUpperCase();
    }).join();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Ui.bg,
      appBar: AppBar(
        backgroundColor: Ui.card,
        elevation: 0.5,
        leading: IconButton(
          icon: Icon(Icons.arrow_back, color: Ui.ink),
          onPressed: () => context.pop(),
        ),
        title: Row(
          children: [
            CircleAvatar(
              backgroundColor: AppColors.primary,
              radius: 18,
              child: Text(
                _initials,
                style: const TextStyle(fontSize: 12, color: Colors.white),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Text(
                _peerName,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.bold,
                  color: Ui.ink,
                ),
              ),
            ),
          ],
        ),
      ),
      body: Column(
        children: [
          const SizedBox(height: 12),
          Text(
            appText(context, 'Aujourd’hui'),
            style: TextStyle(color: Ui.mute, fontSize: 11),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _messages.isEmpty
                ? Center(
                    child: Text(
                      appText(context, 'Envoyez le premier message'),
                      style: TextStyle(color: Ui.mute),
                    ),
                  )
                : ListView.builder(
                    controller: _scrollController,
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    itemCount: _messages.length,
                    itemBuilder: (_, i) {
                      final message = _messages[i];
                      final isMe =
                          _currentUserId.isNotEmpty &&
                          message.senderId == _currentUserId;
                      return _MessageBubble(text: message.content, isMe: isMe);
                    },
                  ),
          ),
          SafeArea(
            child: Container(
              padding: const EdgeInsets.all(12),
              color: Ui.card,
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _controller,
                      textInputAction: TextInputAction.send,
                      onSubmitted: (_) => _send(),
                      decoration: InputDecoration(
                        hintText: appText(context, 'Écrire un message'),
                        filled: true,
                        fillColor: Ui.bg,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(24),
                          borderSide: BorderSide.none,
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: 16,
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(width: 8),
                  CircleAvatar(
                    backgroundColor: AppColors.primary,
                    child: IconButton(
                      icon: _sending
                          ? const SizedBox(
                              width: 16,
                              height: 16,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : const Icon(
                              Icons.send,
                              color: Colors.white,
                              size: 18,
                            ),
                      onPressed: _sending ? null : _send,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MessageBubble extends StatelessWidget {
  final String text;
  final bool isMe;

  const _MessageBubble({required this.text, required this.isMe});

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        constraints: const BoxConstraints(maxWidth: 280),
        decoration: BoxDecoration(
          color: isMe ? AppColors.primary : Ui.card,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(16),
            topRight: const Radius.circular(16),
            bottomLeft: Radius.circular(isMe ? 16 : 4),
            bottomRight: Radius.circular(isMe ? 4 : 16),
          ),
        ),
        child: Text(
          text,
          style: TextStyle(color: isMe ? Colors.white : Ui.ink, fontSize: 14),
        ),
      ),
    );
  }
}
