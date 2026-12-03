import 'package:dio/dio.dart';
import 'package:image_picker/image_picker.dart';
import '../../core/api_client.dart';
import '../../models/listing.dart';

class PropertyService {
  PropertyService({Dio? dio}) : _dio = dio ?? ApiClient.instance.dio;

  final Dio _dio;

  static final _imageTypes = <String, DioMediaType>{
    'jpg': DioMediaType('image', 'jpeg'),
    'jpeg': DioMediaType('image', 'jpeg'),
    'png': DioMediaType('image', 'png'),
    'webp': DioMediaType('image', 'webp'),
  };

  static bool supportsImage(XFile file) =>
      _imageTypes.containsKey(file.name.split('.').last.toLowerCase());

  Future<List<Listing>> fetchAll({
    String? transactionType,
    String? type,
    String? city,
    int? limit,
  }) async {
    final queryParameters = <String, dynamic>{
      'transactionType': ?transactionType,
      'type': ?type,
      if (city case final value? when value.isNotEmpty) 'city': value,
    };
    if (limit != null) queryParameters['limit'] = limit;
    final res = await _dio.get('/properties', queryParameters: queryParameters);
    final list = (res.data['data']['properties'] as List? ?? []);
    return list
        .map((e) => Listing.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<List<Listing>> fetchNearby({
    required double lat,
    required double lng,
    double distance = 5000,
  }) async {
    final res = await _dio.get(
      '/properties/nearby',
      queryParameters: {'lat': lat, 'lng': lng, 'distance': distance},
    );
    final list = (res.data['data']['properties'] as List? ?? []);
    return list
        .map((e) => Listing.fromJson(e as Map<String, dynamic>))
        .where((listing) => listing.lat != null && listing.lng != null)
        .toList();
  }

  Future<Listing> fetchOne(String id) async {
    final res = await _dio.get('/properties/$id');
    final data = res.data['data'];
    final json = (data is Map && data['property'] != null)
        ? data['property']
        : data;
    return Listing.fromJson(json as Map<String, dynamic>);
  }

  Future<String> create(Map<String, dynamic> body) async {
    final res = await _dio.post('/properties', data: body);
    final d = res.data['data'];
    final p = (d is Map && d['property'] != null) ? d['property'] : d;
    return p['_id'].toString();
  }

  /// The backend accepts at most 5 images for a property.
  Future<void> uploadImages(String id, List<XFile> files) async {
    await _sendImages(id, files, method: 'POST');
  }

  Future<void> replaceImages(String id, List<XFile> files) async {
    if (files.isEmpty) {
      throw ArgumentError.value(files.length, 'files', 'At least one image is required');
    }
    await _sendImages(id, files, method: 'PUT');
  }

  Future<void> _sendImages(
    String id,
    List<XFile> files, {
    required String method,
  }) async {
    if (files.length > 5) {
      throw ArgumentError.value(files.length, 'files', 'Maximum 5 images');
    }
    if (files.isEmpty) return;

    final form = FormData();
    for (final file in files) {
      final extension = file.name.split('.').last.toLowerCase();
      final contentType = _imageTypes[extension];
      if (contentType == null) {
        throw ArgumentError.value(
          file.name,
          'file',
          'Only JPEG, PNG, and WebP images are supported',
        );
      }
      form.files.add(
        MapEntry(
          'images',
          MultipartFile.fromBytes(
            await file.readAsBytes(),
            filename: file.name,
            contentType: contentType,
          ),
        ),
      );
    }
    await _dio.request(
      '/properties/$id/images',
      data: form,
      options: Options(method: method, contentType: 'multipart/form-data'),
    );
  }
}
