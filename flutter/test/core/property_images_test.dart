import 'package:darimmo_flutter/core/property_images.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('normalizes current and historical image URL fields', () {
    expect(
      propertyImageUrls({
        'images': [
          {'secure_url': 'https://cdn.example/one.jpg'},
          {'imageUrl': ' https://cdn.example/two.jpg '},
          '',
          {'url': 'not a URL'},
        ],
        'thumbnail': '//cdn.example/three.jpg',
        'imageUrl': 'https://cdn.example/one.jpg',
      }),
      [
        'https://cdn.example/one.jpg',
        'https://cdn.example/two.jpg',
        'https://cdn.example/three.jpg',
      ],
    );
  });

  test('upgrades Cloudinary HTTP URLs and ignores unsupported URLs', () {
    expect(
      normalizePropertyImageUrl('http://res.cloudinary.com/demo/photo.jpg'),
      'https://res.cloudinary.com/demo/photo.jpg',
    );
    expect(normalizePropertyImageUrl('data:image/png;base64,abc'), isNull);
    expect(propertyImageUrls({'images': [], 'image': ''}), isEmpty);
  });
}
