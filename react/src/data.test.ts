import { describe, expect, it } from 'vitest';
import { normalizeImageUrl, normalizeListingImages } from './data';

describe('normalizeListingImages', () => {
  it('extracts URLs from the backend image objects', () => {
    expect(normalizeListingImages([{ url: 'https://cdn.example/one.jpg' }], null))
      .toEqual(['https://cdn.example/one.jpg']);
  });

  it('uses the legacy single-image field when the image list is empty', () => {
    expect(normalizeListingImages([], 'https://cdn.example/legacy.jpg'))
      .toEqual(['https://cdn.example/legacy.jpg']);
  });

  it('uses legacy photos when the current images array is empty', () => {
    expect(normalizeListingImages([[], [{ url: 'https://cdn.example/legacy-photo.jpg' }]], null))
      .toEqual(['https://cdn.example/legacy-photo.jpg']);
  });

  it('accepts multiple historical image shapes and skips malformed values', () => {
    expect(normalizeListingImages(
      [
        { secure_url: 'https://cdn.example/one.jpg' },
        { imageUrl: '  https://cdn.example/two.jpg  ' },
        '',
        { url: 'not a URL' },
      ],
      ['https://cdn.example/one.jpg', { thumbnail: '//cdn.example/three.jpg' }],
    )).toEqual([
      'https://cdn.example/one.jpg',
      'https://cdn.example/two.jpg',
      'https://cdn.example/three.jpg',
    ]);
  });

  it('upgrades Cloudinary HTTP URLs and leaves unsupported URLs absent', () => {
    expect(normalizeImageUrl('http://res.cloudinary.com/demo/photo.jpg'))
      .toBe('https://res.cloudinary.com/demo/photo.jpg');
    expect(normalizeImageUrl('data:image/png;base64,abc')).toBeNull();
    expect(normalizeListingImages([], null)).toEqual([]);
  });
});
