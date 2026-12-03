import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/api_client.dart';
import '../../core/store.dart';
import '../../core/theme.dart';
import '../../core/widgets/listing_card.dart';
import '../../models/listing.dart';
import 'favorite_service.dart';

class FavoritesScreen extends StatefulWidget {
  const FavoritesScreen({super.key});
  @override
  State<FavoritesScreen> createState() => _FavoritesScreenState();
}

class _FavoritesScreenState extends State<FavoritesScreen> {
  late Future<List<Listing>> _future;
  final _service = FavoriteService();

  @override
  void initState() {
    super.initState();
    _future = _service.fetchAll();
  }

  Future<void> _removeFavorite(String id) async {
    try {
      await _service.remove(id);
      AppStore.instance.setFavorite(id, false, persist: false);
      if (mounted) {
        setState(() => _future = _service.fetchAll());
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(apiError(error))),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.bg,
      appBar: AppBar(
        title: const Text('Mes favoris'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () =>
              context.canPop() ? context.pop() : context.go('/profile'),
        ),
      ),
      body: FutureBuilder<List<Listing>>(
        future: _future,
        builder: (context, snap) {
          if (snap.connectionState != ConnectionState.done) {
            return const Center(child: CircularProgressIndicator());
          }
          if (snap.hasError) {
            return Center(child: Text(apiError(snap.error!)));
          }
          final items = snap.data ?? [];
          if (items.isEmpty) {
            return const Center(child: Text('Aucun favori pour le moment'));
          }
          return ListView.separated(
            padding: const EdgeInsets.all(16),
            itemCount: items.length,
            separatorBuilder: (_, _) => const SizedBox(height: 12),
            itemBuilder: (_, i) => ListingRow(
              listing: items[i],
              isFavorite: true,
              onFavoriteTap: () => _removeFavorite(items[i].id),
              onTap: () => context.push('/detail/${items[i].id}'),
            ),
          );
        },
      ),
    );
  }
}
