export type Listing = {
  id: string;
  price: string;
  priceNum: number;
  title: string;
  place: string;
  description?: string;
  address?: string;
  type: 'appartement' | 'villa' | 'terrain' | 'local';
  ch: number;
  sdb: number;
  m2: number;
  colors: [string, string];
  fav: boolean;
  mode: 'acheter' | 'louer';
  lat: number | null;
  lng: number | null;
  images?: string[];
  owner?: { id: string; name: string; email: string };
};

const imageUrlFields = [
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
] as const;

export function normalizeImageUrl(value: unknown): string | null {
  let candidate: unknown = value;
  if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
    const image = candidate as Record<string, unknown>;
    candidate = imageUrlFields
      .map((field) => image[field])
      .find((fieldValue) => typeof fieldValue === 'string' && fieldValue.trim());
  }
  if (typeof candidate !== 'string' || !candidate.trim()) return null;

  const trimmed = candidate.trim();
  const absoluteUrl = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
  try {
    const parsed = new URL(absoluteUrl);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname) return null;
    if (parsed.protocol === 'http:' && parsed.hostname.toLowerCase() === 'res.cloudinary.com') {
      parsed.protocol = 'https:';
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeListingImages(images: unknown, fallback: unknown): string[] {
  const toCandidates = (value: unknown): unknown[] => {
    if (!Array.isArray(value)) return value == null ? [] : [value];
    return value.flatMap((item) => Array.isArray(item) ? item : [item]);
  };
  const candidates = [
    ...toCandidates(images),
    ...toCandidates(fallback),
  ];
  return [...new Set(candidates.map(normalizeImageUrl).filter((url): url is string => url !== null))];
}