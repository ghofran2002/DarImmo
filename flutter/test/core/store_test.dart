import 'package:darimmo_flutter/core/store.dart';
import 'package:darimmo_flutter/models/listing.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('starts without hard-coded demo listings', () {
    final store = AppStore();

    expect(store.listings, isEmpty);
    expect(store.mine, isEmpty);
  });

  test('caches a server listing by id without creating duplicates', () {
    final store = AppStore();
    const listing = Listing(
      id: 'server-property-1',
      title: 'Appartement à Tunis',
      description: 'Un appartement lumineux proche des commodités.',
      type: 'apartment',
      transactionType: 'sale',
      city: 'Tunis',
      address: 'Centre-ville',
      price: 250000,
      surface: 120,
      bedrooms: 2,
      bathrooms: 1,
      images: ['https://example.com/property.jpg'],
      status: 'pending',
      ownerId: 'u1',
    );

    store.cacheListing(listing);
    store.cacheListing(listing.copyWith(status: 'approved'));

    expect(store.byId(listing.id)?.status, 'approved');
    expect(store.listings.where((item) => item.id == listing.id), hasLength(1));
  });
}
