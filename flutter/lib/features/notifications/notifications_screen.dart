import 'package:flutter/material.dart';

import '../../core/api_client.dart';
import '../../core/app_localizations.dart';
import '../../core/theme.dart';
import 'notification_service.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  final _service = NotificationService();
  late Future<List<NotificationEntry>> _future;
  List<NotificationEntry> _notifications = [];
  bool _markingAll = false;
  final Set<String> _marking = {};

  @override
  void initState() {
    super.initState();
    _future = _load();
  }

  Future<List<NotificationEntry>> _load() async {
    final notifications = await _service.fetchAll();
    if (mounted) _notifications = notifications;
    return notifications;
  }

  void _reload() {
    setState(() => _future = _load());
  }

  Future<void> _markRead(NotificationEntry item) async {
    if (item.isRead || _marking.contains(item.id)) return;
    setState(() => _marking.add(item.id));
    try {
      await _service.markRead(item.id);
      if (!mounted) return;
      setState(() {
        _notifications = _notifications
            .map(
              (notification) => notification.id == item.id
                  ? NotificationEntry(
                      id: notification.id,
                      title: notification.title,
                      body: notification.body,
                      createdAt: notification.createdAt,
                      isRead: true,
                    )
                  : notification,
            )
            .toList();
      });
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(apiError(error))));
      }
    } finally {
      if (mounted) setState(() => _marking.remove(item.id));
    }
  }

  Future<void> _markAllRead() async {
    if (_markingAll) return;
    setState(() => _markingAll = true);
    try {
      await _service.markAllRead();
      if (!mounted) return;
      setState(() {
        _notifications = _notifications
            .map(
              (notification) => NotificationEntry(
                id: notification.id,
                title: notification.title,
                body: notification.body,
                createdAt: notification.createdAt,
                isRead: true,
              ),
            )
            .toList();
      });
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(apiError(error))));
      }
    } finally {
      if (mounted) setState(() => _markingAll = false);
    }
  }

  String _date(DateTime? date) {
    if (date == null) return '';
    final local = date.toLocal();
    final now = DateTime.now();
    if (now.difference(local) < const Duration(days: 1) &&
        now.day == local.day) {
      return '${local.hour.toString().padLeft(2, '0')}:${local.minute.toString().padLeft(2, '0')}';
    }
    return '${local.day.toString().padLeft(2, '0')}/${local.month.toString().padLeft(2, '0')}/${local.year}';
  }

  @override
  Widget build(BuildContext context) {
    final unreadCount = _notifications.where((item) => !item.isRead).length;
    return Scaffold(
      backgroundColor: Ui.bg,
      appBar: AppBar(
        title: Text(appText(context, 'Notifications')),
        actions: [
          if (unreadCount > 0)
            IconButton(
              tooltip: appText(context, 'Tout marquer comme lu'),
              onPressed: _markingAll ? null : _markAllRead,
              icon: _markingAll
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.mark_email_read_outlined),
            ),
          IconButton(
            tooltip: appText(context, 'Réessayer'),
            onPressed: _reload,
            icon: const Icon(Icons.refresh),
          ),
        ],
      ),
      body: FutureBuilder<List<NotificationEntry>>(
        future: _future,
        builder: (context, snapshot) {
          if (snapshot.connectionState != ConnectionState.done) {
            return Center(
              child: Text(appText(context, 'Chargement des notifications...')),
            );
          }
          if (snapshot.hasError) {
            return Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(apiError(snapshot.error!)),
                  TextButton(
                    onPressed: _reload,
                    child: Text(appText(context, 'Réessayer')),
                  ),
                ],
              ),
            );
          }
          if (_notifications.isEmpty) {
            return Center(child: Text(appText(context, 'Aucune notification')));
          }
          return RefreshIndicator(
            onRefresh: _refresh,
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: _notifications.length,
              separatorBuilder: (_, _) => const SizedBox(height: 8),
              itemBuilder: (context, index) {
                final item = _notifications[index];
                return Material(
                  color: item.isRead ? Ui.card : Ui.card.withValues(alpha: 0.7),
                  borderRadius: BorderRadius.circular(14),
                  child: ListTile(
                    onTap: item.isRead ? null : () => _markRead(item),
                    leading: Icon(
                      item.isRead
                          ? Icons.notifications_none
                          : Icons.notifications_active_outlined,
                      color: item.isRead ? Ui.mute : AppColors.primary,
                    ),
                    title: Text(
                      item.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: Ui.ink,
                        fontWeight: item.isRead
                            ? FontWeight.w500
                            : FontWeight.w700,
                      ),
                    ),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        if (item.body.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              item.body,
                              maxLines: 3,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(color: Ui.ink),
                            ),
                          ),
                        if (_date(item.createdAt).isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 4),
                            child: Text(
                              _date(item.createdAt),
                              style: TextStyle(color: Ui.mute, fontSize: 12),
                            ),
                          ),
                      ],
                    ),
                    trailing: _marking.contains(item.id)
                        ? const SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : item.isRead
                        ? null
                        : const Icon(Icons.circle, size: 9, color: Colors.red),
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }

  Future<void> _refresh() async {
    final request = _service.fetchAll();
    setState(() => _future = request);
    try {
      final notifications = await request;
      if (mounted) setState(() => _notifications = notifications);
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(apiError(error))));
      }
    }
  }
}
