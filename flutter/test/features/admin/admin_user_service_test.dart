import 'package:darimmo_flutter/features/admin/admin_user_service.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('parses serialized admin properties and populated owners', () {
    final property = AdminProperty.fromJson({
      'id': 'property-1',
      'title': 'Appartement S+2',
      'status': 'approved',
      'city': 'Tunis',
      'address': 'Rue de la Liberté',
      'owner': {'name': 'Sami Ben Ali'},
      'image': 'https://example.com/primary.jpg',
      'images': [
        {'url': 'https://example.com/fallback.jpg'},
      ],
    });

    expect(property.id, 'property-1');
    expect(property.author, 'Sami Ben Ali · Rue de la Liberté · Tunis');
    expect(property.status, 'approved');
    expect(property.imageUrl, 'https://example.com/primary.jpg');
  });

  test('parses dashboard statistics and pending properties', () {
    final dashboard = AdminDashboard.fromJson({
      'stats': {
        'userCount': 12,
        'activeCount': 7,
        'pendingCount': 2,
        'rejectedCount': 1,
      },
      'pendingProperties': [
        {'_id': 'property-2', 'title': 'Villa', 'status': 'pending'},
      ],
    });

    expect(dashboard.userCount, 12);
    expect(dashboard.activeCount, 7);
    expect(dashboard.pendingCount, 2);
    expect(dashboard.rejectedCount, 1);
    expect(dashboard.pendingProperties.single.id, 'property-2');
  });

  test('uses the images array when legacy image fields are empty or invalid', () {
    final property = AdminProperty.fromJson({
      'id': 'property-images',
      'imageUrl': '',
      'thumbnail': 'not a URL',
      'images': [
        {'secure_url': 'https://example.com/property.jpg'},
      ],
    });

    expect(property.imageUrl, 'https://example.com/property.jpg');
  });
}
