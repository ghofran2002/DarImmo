import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import '../property_images.dart';

class PropertyImage extends StatelessWidget {
  const PropertyImage({
    super.key,
    required this.url,
    required this.placeholder,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
  });

  final String? url;
  final Widget placeholder;
  final double? width;
  final double? height;
  final BoxFit fit;

  @override
  Widget build(BuildContext context) {
    final imageUrl = normalizePropertyImageUrl(url);
    if (imageUrl == null) return placeholder;

    return CachedNetworkImage(
      imageUrl: imageUrl,
      width: width,
      height: height,
      fit: fit,
      placeholder: (_, _) => placeholder,
      errorWidget: (_, failedUrl, _) {
        final host = Uri.tryParse(failedUrl)?.host ?? 'invalid URL';
        debugPrint('Property image failed to load from $host.');
        return placeholder;
      },
    );
  }
}
