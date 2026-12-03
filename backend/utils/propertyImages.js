const IMAGE_URL_FIELDS = [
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

function normalizeImageUrl(value) {
  const candidate =
    typeof value === 'string'
      ? value.trim()
      : value && typeof value === 'object'
        ? IMAGE_URL_FIELDS.map((field) => value[field]).find(
            (fieldValue) => typeof fieldValue === 'string' && fieldValue.trim(),
          )
        : null;

  if (typeof candidate !== 'string' || !candidate.trim()) return null;
  const trimmed = candidate.trim();
  const absoluteUrl = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;

  try {
    const parsed = new URL(absoluteUrl);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) {
      return null;
    }
    if (
      parsed.protocol === 'http:' &&
      parsed.hostname.toLowerCase() === 'res.cloudinary.com'
    ) {
      parsed.protocol = 'https:';
      return parsed.toString();
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function getPropertyImageUrls(property) {
  if (!property || typeof property !== 'object') return [];

  const candidates = [
    property.images,
    property.photos,
    property.imageUrl,
    property.image_url,
    property.image,
    property.thumbnail,
    property.thumbnailUrl,
    property.thumbnail_url,
    property.coverImage,
    property.cover,
    property.photo,
  ];
  const urls = [];
  for (const candidate of candidates) {
    const values = Array.isArray(candidate) ? candidate : [candidate];
    for (const value of values) {
      const url = normalizeImageUrl(value);
      if (url && !urls.includes(url)) urls.push(url);
    }
  }
  return urls;
}

module.exports = { getPropertyImageUrls, normalizeImageUrl };
