const _imageUrlFields = [
  'url',
  'secure_url',
  'secureUrl',
  'imageUrl',
  'image_url',
  'image',
  'thumbnail',
  'thumbnailUrl',
  'thumbnail_url',
  'coverImage',
  'cover',
  'photo',
  'photos',
  'src',
];

String? normalizePropertyImageUrl(Object? value) {
  Object? candidate = value;
  if (candidate is Map) {
    final image = candidate;
    for (final field in _imageUrlFields) {
      final fieldValue = image[field];
      if (fieldValue is String && fieldValue.trim().isNotEmpty) {
        candidate = fieldValue;
        break;
      }
    }
  }
  if (candidate is! String || candidate.trim().isEmpty) return null;

  final trimmed = candidate.trim();
  final absoluteUrl = trimmed.startsWith('//') ? 'https:$trimmed' : trimmed;
  final uri = Uri.tryParse(absoluteUrl);
  if (uri == null ||
      !{'http', 'https'}.contains(uri.scheme.toLowerCase()) ||
      uri.host.isEmpty) {
    return null;
  }
  if (uri.scheme.toLowerCase() == 'http' &&
      uri.host.toLowerCase() == 'res.cloudinary.com') {
    return uri.replace(scheme: 'https').toString();
  }
  return uri.toString();
}

List<String> propertyImageUrls(Map<String, dynamic> property) {
  final candidates = [
    property['images'],
    property['photos'],
    property['imageUrl'],
    property['image_url'],
    property['image'],
    property['thumbnail'],
    property['thumbnailUrl'],
    property['thumbnail_url'],
    property['coverImage'],
    property['cover'],
    property['photo'],
  ];
  final urls = <String>[];
  for (final candidate in candidates) {
    final values = candidate is List ? candidate : [candidate];
    for (final value in values) {
      final url = normalizePropertyImageUrl(value);
      if (url != null && !urls.contains(url)) urls.add(url);
    }
  }
  return urls;
}
