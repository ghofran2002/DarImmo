import 'package:darimmo_flutter/models/listing.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('parses backend ISO-8601 timestamps', () {
    final createdAt = DateTime.parse('2026-11-25T15:31:25.483Z');
    final listing = Listing.fromJson({
      'id': 'listing-1',
      'title': 'Appartement',
      'price': 250000,
      'surface': 90,
      'createdAt': '2026-11-25T15:31:25.483Z',
    });

    expect(listing.createdAt, createdAt.millisecondsSinceEpoch);
  });

  test('continues to accept numeric timestamps', () {
    final listing = Listing.fromJson({
      'id': 'listing-1',
      'title': 'Appartement',
      'price': 250000,
      'surface': 90,
      'createdAt': 1785051085483,
    });

    expect(listing.createdAt, 1785051085483);
  });

  test('does not inject default address or owner details', () {
    final listing = Listing.fromJson({
      'id': 'listing-2',
      'title': 'Appartement',
      'price': 250000,
      'surface': 90,
    });

    expect(listing.address, isEmpty);
    expect(listing.locationLabel, isEmpty);
    expect(listing.ownerId, isEmpty);
    expect(listing.ownerName, isEmpty);
    expect(listing.phone, isEmpty);
  });

  test('reads a single image URL from legacy backend fields', () {
    final listing = Listing.fromJson({
      'id': 'listing-image',
      'images': [],
      'image': 'https://example.com/property.jpg',
    });

    expect(listing.imageUrl, 'https://example.com/property.jpg');
  });

  test('normalizes multiple image formats and ignores empty or invalid URLs', () {
    final listing = Listing.fromJson({
      'id': 'listing-image-formats',
      'images': [
        {'secure_url': 'https://cdn.example/one.jpg'},
        {'imageUrl': ' https://cdn.example/two.jpg '},
        '',
        {'url': 'not a URL'},
      ],
      'thumbnail': '//cdn.example/three.jpg',
      'imageUrl': 'https://cdn.example/one.jpg',
    });

    expect(listing.images, [
      'https://cdn.example/one.jpg',
      'https://cdn.example/two.jpg',
      'https://cdn.example/three.jpg',
    ]);
  });

  test('upgrades Cloudinary HTTP URLs and keeps listings without images empty', () {
    final listing = Listing.fromJson({
      'id': 'listing-cloudinary-image',
      'images': [],
      'image': 'http://res.cloudinary.com/demo/property.jpg',
    });
    final emptyListing = Listing.fromJson({
      'id': 'listing-no-image',
      'images': [],
    });

    expect(listing.imageUrl, 'https://res.cloudinary.com/demo/property.jpg');
    expect(emptyListing.images, isEmpty);
    expect(emptyListing.imageUrl, isNull);
  });

  test('shows the property address together with its city', () {
    final listing = Listing.fromJson({
      'id': 'listing-3',
      'title': 'Appartement',
      'address': 'Rue de la Liberté',
      'city': 'Tunis',
      'price': 250000,
      'surface': 90,
    });

    expect(listing.locationLabel, 'Rue de la Liberté, Tunis');
    expect(listing.details, startsWith('Rue de la Liberté, Tunis ·'));
  });

  test('normalizes backend property types for Flutter filters', () {
    final listing = Listing.fromJson({
      'id': 'listing-4',
      'type': 'appartement',
      'transactionType': 'sale',
    });

    expect(listing.type, 'apartment');
    expect(listing.typeLabel, 'Appartement');
  });
}
