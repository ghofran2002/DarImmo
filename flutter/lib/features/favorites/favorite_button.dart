import 'package:flutter/material.dart';
import '../../core/theme.dart';
import '../../core/store.dart';

class FavoriteButton extends StatefulWidget {
  final String listingId;
  final bool compact;
  const FavoriteButton({
    super.key,
    required this.listingId,
    this.compact = false,
  });
  @override
  State<FavoriteButton> createState() => _FavoriteButtonState();
}

class _FavoriteButtonState extends State<FavoriteButton> {
  bool _busy = false;

  Future<void> _toggle() async {
    setState(() => _busy = true);
    await AppStore.instance.toggleFavorite(widget.listingId);
    if (mounted) setState(() => _busy = false);
  }

  @override
  Widget build(BuildContext context) {
    final size = widget.compact ? 32.0 : 40.0;
    return ListenableBuilder(
      listenable: AppStore.instance,
      builder: (context, _) {
        final fav = AppStore.instance.isFavorite(widget.listingId);
        return SizedBox(
          width: size,
          height: size,
          child: Material(
            color: Colors.white,
            shape: const CircleBorder(),
            child: IconButton(
              padding: EdgeInsets.zero,
              constraints: BoxConstraints.tightFor(width: size, height: size),
              iconSize: widget.compact ? 18 : 24,
              tooltip: fav ? 'Retirer des favoris' : 'Ajouter aux favoris',
              icon: Icon(
                fav ? Icons.favorite : Icons.favorite_border,
                color: fav ? Colors.red : AppColors.price,
              ),
              onPressed: _busy ? null : _toggle,
            ),
          ),
        );
      },
    );
  }
}
