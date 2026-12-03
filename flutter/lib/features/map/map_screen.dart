import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';

import '../../core/api_client.dart';
import '../../core/app_localizations.dart';
import '../../core/store.dart';
import '../../core/theme.dart';
import '../../core/widgets/app_bottom_nav.dart';
import '../../core/widgets/property_image.dart';
import '../../models/listing.dart';
import '../home/property_service.dart';

class _GeocodedPlace {
  const _GeocodedPlace({required this.name, required this.point});

  final String name;
  final LatLng point;
}

class MapScreen extends StatefulWidget {
  const MapScreen({super.key});

  @override
  State<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends State<MapScreen> {
  final MapController _mapController = MapController();
  final TextEditingController _search = TextEditingController();
  List<Listing> _listings = [];
  Listing? _selected;
  LatLng? _searchedLocation;
  bool _loading = true;
  bool _searchingPlace = false;
  DateTime? _lastGeocodingRequest;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _load({String? city}) async {
    setState(() => _loading = true);
    try {
      final listings = await PropertyService().fetchAll(city: city, limit: 100);
      if (!mounted) return;
      AppStore.instance.cacheListings(listings);
      setState(() {
        _listings = listings
            .where((item) => item.lat != null && item.lng != null)
            .toList();
        _selected = _listings.isEmpty ? null : _listings.first;
        _loading = false;
      });
      if (_selected?.lat != null && _selected?.lng != null) {
        _mapController.move(LatLng(_selected!.lat!, _selected!.lng!), 12);
      }
    } catch (error) {
      if (!mounted) return;
      setState(() => _loading = false);
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(apiError(error))));
    }
  }

  Future<void> _searchLocation() async {
    final query = _search.text.trim();
    if (query.isEmpty || _searchingPlace) {
      if (query.isEmpty) _showMessage('Saisissez un emplacement');
      return;
    }

    setState(() => _searchingPlace = true);
    try {
      final previousRequest = _lastGeocodingRequest;
      if (previousRequest != null) {
        final elapsed = DateTime.now().difference(previousRequest);
        if (elapsed < const Duration(seconds: 1)) {
          await Future<void>.delayed(const Duration(seconds: 1) - elapsed);
        }
      }
      if (!mounted) return;
      _lastGeocodingRequest = DateTime.now();
      final response = await Dio().get<List<dynamic>>(
        'https://nominatim.openstreetmap.org/search',
        queryParameters: {
          'q': query,
          'format': 'jsonv2',
          'limit': 5,
          'countrycodes': 'tn',
          'addressdetails': 1,
        },
        options: Options(
          headers: kIsWeb ? null : {'User-Agent': 'DarImmoFlutter/1.0'},
          connectTimeout: const Duration(seconds: 10),
          receiveTimeout: const Duration(seconds: 12),
        ),
      );
      final places = (response.data ?? const [])
          .whereType<Map>()
          .map((item) {
            final latitude = double.tryParse(item['lat']?.toString() ?? '');
            final longitude = double.tryParse(item['lon']?.toString() ?? '');
            final name = item['display_name']?.toString() ?? '';
            if (latitude == null ||
                longitude == null ||
                !latitude.isFinite ||
                !longitude.isFinite ||
                name.isEmpty) {
              return null;
            }
            return _GeocodedPlace(
              name: name,
              point: LatLng(latitude, longitude),
            );
          })
          .whereType<_GeocodedPlace>()
          .toList();

      if (!mounted) return;
      if (places.isEmpty) {
        _showMessage('Aucun résultat trouvé');
        return;
      }
      final place = places.length == 1
          ? places.first
          : await _choosePlace(places);
      if (place != null && mounted) await _showPlace(place);
    } catch (error) {
      if (mounted) _showMessage(apiError(error));
    } finally {
      if (mounted) setState(() => _searchingPlace = false);
    }
  }

  Future<_GeocodedPlace?> _choosePlace(List<_GeocodedPlace> places) {
    return showModalBottomSheet<_GeocodedPlace>(
      context: context,
      builder: (context) => SafeArea(
        child: ListView.separated(
          shrinkWrap: true,
          itemCount: places.length,
          separatorBuilder: (_, _) => const Divider(height: 1),
          itemBuilder: (context, index) {
            final place = places[index];
            return ListTile(
              leading: const Icon(Icons.location_on_outlined),
              title: Text(
                place.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
              ),
              onTap: () => Navigator.pop(context, place),
            );
          },
        ),
      ),
    );
  }

  Future<void> _showPlace(_GeocodedPlace place) async {
    setState(() {
      _searchedLocation = place.point;
      _selected = null;
      _loading = true;
    });
    _mapController.move(place.point, 14);
    try {
      final listings = await PropertyService().fetchNearby(
        lat: place.point.latitude,
        lng: place.point.longitude,
      );
      if (!mounted) return;
      AppStore.instance.cacheListings(listings);
      setState(() {
        _listings = listings;
        _selected = listings.isEmpty ? null : listings.first;
        _loading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() => _loading = false);
      _showMessage(apiError(error));
    }
  }

  Future<void> _goToCurrentLocation() async {
    try {
      if (!await Geolocator.isLocationServiceEnabled()) {
        _showMessage('Le service de localisation est désactivé');
        return;
      }
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.denied) {
        _showMessage('Permission de localisation refusée');
        return;
      }
      if (permission == LocationPermission.deniedForever) {
        _showMessage('Autorisez la localisation dans les réglages');
        return;
      }

      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 15),
        ),
      );
      if (!mounted) return;
      final point = LatLng(position.latitude, position.longitude);
      setState(() => _searchedLocation = point);
      _mapController.move(point, 15);
    } catch (error) {
      if (mounted) _showMessage(apiError(error));
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(appText(context, message))));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (_selected != null)
            SafeArea(
              top: false,
              bottom: false,
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
                child: _propertyPreview(_selected!),
              ),
            ),
          const AppBottomNav(index: 1),
        ],
      ),
      body: Stack(
        children: [
          FlutterMap(
            mapController: _mapController,
            options: const MapOptions(
              initialCenter: LatLng(36.8784, 10.3247),
              initialZoom: 12,
              interactionOptions: InteractionOptions(
                flags: InteractiveFlag.all,
              ),
            ),
            children: [
              TileLayer(
                urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                userAgentPackageName: 'com.darimmo.darimmo_flutter',
              ),
              MarkerLayer(
                markers: [
                  ..._listings.map((listing) {
                    final selected = _selected?.id == listing.id;
                    return Marker(
                      point: LatLng(listing.lat!, listing.lng!),
                      width: 92,
                      height: 44,
                      alignment: Alignment.topCenter,
                      child: GestureDetector(
                        onTap: () => setState(() => _selected = listing),
                        child: Container(
                          alignment: Alignment.center,
                          decoration: BoxDecoration(
                            color: selected ? AppColors.primary : Ui.card,
                            borderRadius: BorderRadius.circular(20),
                            border: Border.all(
                              color: AppColors.primary,
                              width: selected ? 0 : 1.5,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: Colors.black.withValues(alpha: 0.12),
                                blurRadius: 8,
                              ),
                            ],
                          ),
                          child: Text(
                            listing.shortPrice,
                            style: TextStyle(
                              color: selected
                                  ? Colors.white
                                  : AppColors.primary,
                              fontWeight: FontWeight.bold,
                              fontSize: 13,
                            ),
                          ),
                        ),
                      ),
                    );
                  }),
                  if (_searchedLocation != null)
                    Marker(
                      point: _searchedLocation!,
                      width: 42,
                      height: 42,
                      child: const Icon(
                        Icons.location_pin,
                        color: Colors.red,
                        size: 40,
                      ),
                    ),
                ],
              ),
            ],
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  Container(
                    decoration: BoxDecoration(
                      color: Ui.card,
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(color: Color(0x22000000), blurRadius: 10),
                      ],
                    ),
                    child: IconButton(
                      icon: const Icon(Icons.arrow_back),
                      onPressed: () => context.pop(),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Container(
                      height: 48,
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(24),
                        boxShadow: const [
                          BoxShadow(color: Color(0x22000000), blurRadius: 10),
                        ],
                      ),
                      child: TextField(
                        controller: _search,
                        textInputAction: TextInputAction.search,
                        onSubmitted: (_) => _searchLocation(),
                        decoration: InputDecoration(
                          isDense: true,
                          hintText: appText(
                            context,
                            'Ville, quartier ou adresse',
                          ),
                          prefixIcon: Icon(
                            Icons.search,
                            color: Ui.mute,
                            size: 20,
                          ),
                          border: InputBorder.none,
                          filled: false,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          Positioned(
            top: MediaQuery.of(context).padding.top + 80,
            left: 0,
            right: 0,
            child: Center(
              child: ElevatedButton.icon(
                onPressed: _loading || _searchingPlace ? null : _searchLocation,
                icon: _loading || _searchingPlace
                    ? const SizedBox(
                        width: 16,
                        height: 16,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: Colors.white,
                        ),
                      )
                    : const Icon(Icons.search, size: 18),
                label: Text(appText(context, 'Rechercher dans cette zone')),
                style: ElevatedButton.styleFrom(
                  minimumSize: const Size(0, 40),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(20),
                  ),
                ),
              ),
            ),
          ),
          Positioned(
            bottom: 16,
            right: 16,
            child: FloatingActionButton(
              heroTag: 'map-location',
              mini: true,
              backgroundColor: Ui.card,
              onPressed: _goToCurrentLocation,
              child: const Icon(Icons.my_location, color: AppColors.primary),
            ),
          ),
        ],
      ),
    );
  }

  Widget _propertyPreview(Listing listing) {
    return GestureDetector(
      onTap: () => context.push('/detail/${listing.id}'),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: Ui.card,
          borderRadius: BorderRadius.circular(16),
          boxShadow: const [
            BoxShadow(color: Color(0x22000000), blurRadius: 20),
          ],
        ),
        child: Row(
          children: [
            Container(
              width: 80,
              height: 80,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(12),
                gradient: const LinearGradient(
                  colors: [AppColors.primary, AppColors.teal],
                ),
              ),
              child: listing.imageUrl == null
                  ? const Icon(Icons.home_work, color: Colors.white54)
                  : ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: PropertyImage(
                        url: listing.imageUrl,
                        width: 80,
                        height: 80,
                        placeholder: const Icon(
                          Icons.home_work,
                          color: Colors.white54,
                        ),
                      ),
                    ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    listing.priceLabel,
                    style: const TextStyle(
                      color: AppColors.price,
                      fontSize: 18,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  Text(
                    listing.title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      fontSize: 14,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    listing.details,
                    style: TextStyle(color: Ui.mute, fontSize: 11),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
