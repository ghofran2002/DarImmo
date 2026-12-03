import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../models/listing.dart';
import '../features/favorites/favorite_service.dart';
import '../features/messaging/message_service.dart';

class AppUser {
  final String id;
  String name;
  final String email;
  String phone;
  final String role;

  AppUser({
    required this.id,
    required this.name,
    required this.email,
    required this.phone,
    required this.role,
  });

  String get initials {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty || parts.first.isEmpty) return '?';
    if (parts.length == 1) return parts.first.substring(0, 1).toUpperCase();
    return (parts.first[0] + parts.last[0]).toUpperCase();
  }
}

class AppStore extends ChangeNotifier {
  static final instance = AppStore();
  static const _settingsStorage = FlutterSecureStorage();
  static const _darkKey = 'preference.dark';
  static const _languageKey = 'preference.language';

  AppStore();

  final List<Listing> listings = [];
  final Set<String> favoriteIds = {};

  AppUser? current;
  int conversationCount = 0;
  int unreadMessageCount = 0;
  bool dark = false;
  String language = 'Français';
  Timer? _unreadMessageTimer;
  bool _refreshingUnreadCount = false;
  int _authGeneration = 0;

  String get localeCode => switch (language) {
    'English' => 'en',
    'العربية' => 'ar',
    _ => 'fr',
  };

  Future<void> loadPreferences() async {
    try {
      final values = await Future.wait([
        _settingsStorage.read(key: _darkKey),
        _settingsStorage.read(key: _languageKey),
      ]);
      dark = values[0] == 'true';
      language = switch (values[1]) {
        'English' => 'English',
        'العربية' => 'العربية',
        _ => 'Français',
      };
    } catch (error) {
      debugPrint('Impossible de charger les préférences: $error');
    }
  }

  Future<void> _savePreference(String key, String value) async {
    try {
      await _settingsStorage.write(key: key, value: value);
    } catch (error) {
      debugPrint('Impossible d’enregistrer une préférence: $error');
    }
  }

  static const meLat = 36.8065;
  static const meLng = 10.1815;

  List<Listing> get approved =>
      listings.where((l) => l.status == 'approved').toList();

  List<Listing> get pending =>
      listings.where((l) => l.status == 'pending').toList();

  List<Listing> get mine {
    final userId = current?.id;
    if (userId == null) return [];
    return listings.where((listing) => listing.ownerId == userId).toList()
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
  }

  List<Listing> get favorites =>
      listings.where((l) => favoriteIds.contains(l.id)).toList();

  Listing? byId(String id) {
    for (final l in listings) {
      if (l.id == id) return l;
    }
    return null;
  }

  void cacheListing(Listing listing) {
    cacheListings([listing]);
  }

  void cacheListings(Iterable<Listing> remoteListings) {
    for (final listing in remoteListings) {
      final index = listings.indexWhere((item) => item.id == listing.id);
      if (index == -1) {
        listings.insert(0, listing);
      } else {
        listings[index] = listing;
      }
    }
    notifyListeners();
  }

  void replaceListings(List<Listing> remoteListings) {
    listings
      ..clear()
      ..addAll(remoteListings);
    notifyListeners();
    syncFavorites();
  }

  void logout() {
    _authGeneration++;
    _unreadMessageTimer?.cancel();
    _unreadMessageTimer = null;
    conversationCount = 0;
    unreadMessageCount = 0;
    current = null;
    favoriteIds.clear();
    notifyListeners();
  }

  void setAuthenticatedUser({
    required String id,
    required String name,
    required String email,
    required String phone,
    required String role,
  }) {
    _authGeneration++;
    conversationCount = 0;
    current = AppUser(
      id: id,
      name: name,
      email: email,
      phone: phone,
      role: role,
    );
    notifyListeners();
    syncFavorites();
    syncMessages();
    _startUnreadMessagePolling();
  }

  void setConversationCount(int count) {
    conversationCount = count;
    notifyListeners();
  }

  Future<void> syncMessages() async {
    try {
      final conversations = await MessageService().fetchConversations();
      setConversationCount(conversations.length);
    } catch (error) {
      debugPrint('Impossible de synchroniser les conversations: $error');
    }
    await refreshUnreadMessageCount();
  }

  void _startUnreadMessagePolling() {
    _unreadMessageTimer?.cancel();
    unawaited(refreshUnreadMessageCount());
    _unreadMessageTimer = Timer.periodic(
      const Duration(seconds: 60),
      (_) => unawaited(refreshUnreadMessageCount()),
    );
  }

  Future<void> refreshUnreadMessageCount() async {
    if (current == null || _refreshingUnreadCount) return;
    _refreshingUnreadCount = true;
    final requestGeneration = _authGeneration;
    try {
      final count = await MessageService().fetchUnreadCount();
      if (current != null && requestGeneration == _authGeneration) {
        unreadMessageCount = count;
        notifyListeners();
      }
    } catch (error) {
      debugPrint('Impossible de synchroniser les messages non lus: $error');
    } finally {
      _refreshingUnreadCount = false;
    }
  }

  void updateProfile(String name, String phone) {
    final u = current;
    if (u == null) return;
    u.name = name.trim();
    u.phone = phone.trim();
    notifyListeners();
  }

  void setDark(bool value) {
    dark = value;
    notifyListeners();
    unawaited(_savePreference(_darkKey, value.toString()));
  }

  void setLanguage(String value) {
    language = value;
    notifyListeners();
    unawaited(_savePreference(_languageKey, value));
  }

  bool isFavorite(String id) => favoriteIds.contains(id);

  Future<void> syncFavorites() async {
    try {
      final remoteFavorites = await FavoriteService().fetchAll();
      favoriteIds
        ..clear()
        ..addAll(remoteFavorites.map((listing) => listing.id));
      notifyListeners();
    } catch (_) {
      // Keep the current favorites when the API is unavailable.
    }
  }

  void setFavorite(String id, bool favorite, {bool persist = true}) {
    if (favorite) {
      favoriteIds.add(id);
    } else {
      favoriteIds.remove(id);
    }
    notifyListeners();

    if (persist) {
      _persistFavorite(id, favorite);
    }
  }

  Future<void> toggleFavorite(String id) async {
    final favorite = !isFavorite(id);
    setFavorite(id, favorite, persist: false);

    try {
      await _persistFavorite(id, favorite);
    } catch (_) {
      setFavorite(id, !favorite, persist: false);
    }
  }

  Future<void> _persistFavorite(String id, bool favorite) async {
    final service = FavoriteService();
    if (favorite) {
      await service.add(id);
    } else {
      await service.remove(id);
    }
  }

  List<Listing> search({
    required String mode,
    String type = '',
    String query = '',
    double minPrice = 0,
    double maxPrice = 100000000,
    int minBeds = 0,
    bool aroundMe = false,
    double radiusKm = 10,
    String sort = 'recent',
  }) {
    final q = query.trim().toLowerCase();
    final hits = approved.where((l) {
      if (mode.isNotEmpty && l.transactionType != mode) return false;
      if (type.isNotEmpty && l.type != type) return false;
      if (l.price < minPrice || l.price > maxPrice) return false;
      if (minBeds > 0 && l.bedrooms < minBeds) return false;
      if (q.isNotEmpty &&
          !l.city.toLowerCase().contains(q) &&
          !l.title.toLowerCase().contains(q) &&
          !l.address.toLowerCase().contains(q)) {
        return false;
      }
      if (aroundMe && l.lat != null && l.lng != null) {
        if (kmBetween(meLat, meLng, l.lat!, l.lng!) > radiusKm) return false;
      }
      return true;
    }).toList();

    switch (sort) {
      case 'price_asc':
        hits.sort((a, b) => a.price.compareTo(b.price));
      case 'price_desc':
        hits.sort((a, b) => b.price.compareTo(a.price));
      default:
        hits.sort((a, b) => b.createdAt.compareTo(a.createdAt));
    }
    return hits;
  }

  List<Listing> near(String mode) {
    final hits = search(mode: mode);
    hits.sort((a, b) {
      final da = a.lat == null
          ? 9999.0
          : kmBetween(meLat, meLng, a.lat!, a.lng!);
      final db = b.lat == null
          ? 9999.0
          : kmBetween(meLat, meLng, b.lat!, b.lng!);
      return da.compareTo(db);
    });
    return hits;
  }
}

double kmBetween(double lat1, double lon1, double lat2, double lon2) {
  const r = 6371.0;
  double rad(double d) => d * math.pi / 180;
  final dLat = rad(lat2 - lat1);
  final dLon = rad(lon2 - lon1);
  final a =
      math.pow(math.sin(dLat / 2), 2) +
      math.cos(rad(lat1)) *
          math.cos(rad(lat2)) *
          math.pow(math.sin(dLon / 2), 2);
  return 2 * r * math.asin(math.sqrt(a));
}
