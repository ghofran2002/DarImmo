import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:darimmo_flutter/features/home/property_service.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:image_picker/image_picker.dart';

void main() {
  test('fetches and parses a requested page size', () async {
    final adapter = _RecordingAdapter(
      responseBody: jsonEncode({
        'success': true,
        'data': {
          'properties': [
            {
              'id': 'property-1',
              'title': 'Appartement à Tunis',
              'transactionType': 'sale',
              'type': 'appartement',
              'status': 'approved',
              'city': 'Tunis',
              'price': 250000,
              'surface': 90,
            },
          ],
        },
      }),
    );
    final dio = Dio(BaseOptions(baseUrl: 'https://example.test/api'))
      ..httpClientAdapter = adapter;
    final service = PropertyService(dio: dio);

    final listings = await service.fetchAll(limit: 100);

    expect(adapter.requestOptions?.queryParameters['limit'], 100);
    expect(listings, hasLength(1));
    expect(listings.single.id, 'property-1');
    expect(listings.single.type, 'apartment');
  });

  test('uploads photos as multipart images to the property endpoint', () async {
    final directory = await Directory.systemTemp.createTemp('darimmo-images-');
    final photo = File(
      '${directory.path}${Platform.pathSeparator}living-room.jpg',
    );
    await photo.writeAsBytes([1, 2, 3]);
    final adapter = _RecordingAdapter();
    final dio = Dio(BaseOptions(baseUrl: 'https://example.test/api'))
      ..httpClientAdapter = adapter;
    final service = PropertyService(dio: dio);

    try {
      await service.uploadImages('property-1', [XFile(photo.path)]);
    } finally {
      await directory.delete(recursive: true);
    }

    expect(adapter.requestOptions?.method, 'POST');
    expect(adapter.requestOptions?.path, '/properties/property-1/images');
    expect(
      adapter.requestOptions?.contentType,
      startsWith('multipart/form-data;'),
    );
    expect(adapter.body, contains('name="images"'));
    expect(adapter.body, contains('filename="living-room.jpg"'));
    expect(adapter.body, contains('content-type: image/jpeg'));
  });

  test('replaces property photos with a multipart PUT request', () async {
    final directory = await Directory.systemTemp.createTemp(
      'darimmo-replace-images-',
    );
    final photo = File(
      '${directory.path}${Platform.pathSeparator}replacement.jpg',
    );
    await photo.writeAsBytes([1, 2, 3]);
    final adapter = _RecordingAdapter();
    final dio = Dio(BaseOptions(baseUrl: 'https://example.test/api'))
      ..httpClientAdapter = adapter;
    final service = PropertyService(dio: dio);

    try {
      await service.replaceImages('property-1', [XFile(photo.path)]);
    } finally {
      await directory.delete(recursive: true);
    }

    expect(adapter.requestOptions?.method, 'PUT');
    expect(adapter.requestOptions?.path, '/properties/property-1/images');
    expect(adapter.body, contains('filename="replacement.jpg"'));
  });

  test('rejects more than five photos without making a request', () async {
    final adapter = _RecordingAdapter();
    final dio = Dio(BaseOptions(baseUrl: 'https://example.test/api'))
      ..httpClientAdapter = adapter;
    final service = PropertyService(dio: dio);
    final files = List.generate(
      6,
      (index) =>
          XFile.fromData(Uint8List.fromList([index]), path: 'photo-$index.jpg'),
    );

    await expectLater(
      service.uploadImages('property-1', files),
      throwsArgumentError,
    );
    expect(adapter.requestOptions, isNull);
  });
}

class _RecordingAdapter implements HttpClientAdapter {
  _RecordingAdapter({this.responseBody = '{"success":true}'});

  final String responseBody;
  RequestOptions? requestOptions;
  String? body;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requestOptions = options;
    if (requestStream != null) {
      final bytes = <int>[];
      await for (final chunk in requestStream) {
        bytes.addAll(chunk);
      }
      body = utf8.decode(bytes, allowMalformed: true);
    }
    return ResponseBody.fromString(
      responseBody,
      200,
      headers: {
        Headers.contentTypeHeader: ['application/json'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}
