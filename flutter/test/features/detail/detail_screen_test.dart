import 'package:darimmo_flutter/core/store.dart';
import 'package:darimmo_flutter/features/detail/detail_screen.dart';
import 'package:darimmo_flutter/models/listing.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('shows an image placeholder when a listing has no photo', (
    tester,
  ) async {
    const listing = Listing(
      id: 'listing-without-photo',
      title: 'Appartement à Tunis',
      description: 'Un appartement lumineux proche des commodités.',
      type: 'apartment',
      transactionType: 'sale',
      city: 'Tunis',
      address: 'Centre-ville',
      price: 250000,
      surface: 90,
      bedrooms: 2,
      bathrooms: 1,
      images: [],
      status: 'approved',
    );
    final store = AppStore.instance;
    store.listings.removeWhere((item) => item.id == listing.id);
    store.listings.add(listing);
    addTearDown(
      () => store.listings.removeWhere((item) => item.id == listing.id),
    );

    await tester.pumpWidget(
      const MaterialApp(home: DetailScreen(id: 'listing-without-photo')),
    );

    expect(find.byIcon(Icons.home_work_outlined), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
