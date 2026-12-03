import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:latlong2/latlong.dart';
import '../../core/api_client.dart';
import '../../core/store.dart';
import '../../core/theme.dart';
import '../../core/widgets/premium_components.dart';
import '../../features/home/property_service.dart';

const _locationSuggestions = [
  'Tunis',
  'La Marsa',
  'Les Berges du Lac',
  'Gammarth',
  'Carthage',
  'Hammamet',
  'Bizerte',
  'Ras Jebel',
  'Menzel Bourguiba',
  'Menzel Jemil',
  'El Alia',
  'Zarzouna',
  'Tunis, La Marsa',
  'Sousse, Hammamet',
];

class _PublishPhoto {
  const _PublishPhoto(this.file, this.bytes);

  final XFile file;
  final Uint8List bytes;
}

class PublishScreen extends StatefulWidget {
  const PublishScreen({super.key});
  @override
  State<PublishScreen> createState() => _PublishScreenState();
}

class _PublishScreenState extends State<PublishScreen> {
  int _step = 0;
  String _mode = '';
  String _type = '';
  final _title = TextEditingController();
  final _desc = TextEditingController();
  final _price = TextEditingController();
  final _surface = TextEditingController();
  final _land = TextEditingController();
  final _address = TextEditingController();
  final _imagePicker = ImagePicker();
  final _propertyService = PropertyService();
  int? _beds;
  int? _baths;
  final List<_PublishPhoto> _photos = [];
  String? _createdPropertyId;
  bool _imagesUploaded = false;
  bool _publishing = false;
  String _city = '';
  double? _lat;
  double? _lng;
  bool _locationSelected = false;
  bool _mapExpanded = false;

  @override
  void dispose() {
    _title.dispose();
    _desc.dispose();
    _price.dispose();
    _surface.dispose();
    _land.dispose();
    _address.dispose();
    super.dispose();
  }

  void _toast(String t) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(t)));
  }

  bool _validate() {
    if (_step == 0) {
      if (_mode.isEmpty) {
        _toast('Choisissez une transaction');
        return false;
      }
    }
    if (_step == 1) {
      if (_type.isEmpty) {
        _toast('Choisissez un type de bien');
        return false;
      }
      if (_title.text.trim().length < 5) {
        _toast('Le titre doit contenir au moins 5 caractères');
        return false;
      }
      if (_desc.text.trim().length < 20) {
        _toast('La description doit contenir au moins 20 caractères');
        return false;
      }
    }
    if (_step == 1) {
      final price = double.tryParse(_price.text.replaceAll(' ', '')) ?? 0;
      final surface = int.tryParse(_surface.text) ?? 0;
      final land = int.tryParse(_land.text);
      if (price <= 0) {
        _toast('Indiquez un prix');
        return false;
      }
      if (surface <= 0) {
        _toast('Indiquez la surface');
        return false;
      }
      if (_land.text.trim().isNotEmpty && (land == null || land < 0)) {
        _toast('Indiquez une surface de terrain valide');
        return false;
      }
    }
    if (_step == 2) {
      if (_city.trim().isEmpty) {
        _toast('Indiquez une ville ou une adresse');
        return false;
      }
      if (_address.text.trim().isEmpty) {
        _toast('Indiquez l’adresse');
        return false;
      }
    }
    return true;
  }

  Future<void> _next() async {
    if (!_validate()) return;
    if (_step < 4) {
      setState(() => _step++);
      return;
    }
    await _publish();
  }

  Future<void> _pickPhotos({bool camera = false}) async {
    final remaining = 5 - _photos.length;
    if (remaining <= 0 || _createdPropertyId != null) return;
    try {
      final List<XFile> files;
      if (camera) {
        final photo = await _imagePicker.pickImage(
          source: ImageSource.camera,
          imageQuality: 85,
          maxWidth: 1920,
        );
        files = photo == null ? [] : [photo];
      } else {
        files = await _imagePicker.pickMultiImage(
          limit: remaining,
          imageQuality: 85,
          maxWidth: 1920,
        );
      }
      if (!mounted || files.isEmpty) return;

      final selected = <_PublishPhoto>[];
      for (final file in files) {
        if (!PropertyService.supportsImage(file)) {
          _toast('${file.name} doit être au format JPEG, PNG ou WebP');
          continue;
        }
        final bytes = await file.readAsBytes();
        if (bytes.length > 5 * 1024 * 1024) {
          _toast('${file.name} dépasse la limite de 5 Mo');
          continue;
        }
        selected.add(_PublishPhoto(file, bytes));
      }
      if (!mounted || selected.isEmpty) return;
      setState(() => _photos.addAll(selected.take(remaining)));
    } on PlatformException {
      _toast('Impossible d’ouvrir la galerie. Réessayez.');
    }
  }

  Future<void> _publish() async {
    final city = _city.trim();
    if (city.isEmpty) {
      _toast('Indiquez une ville ou une adresse');
      return;
    }
    setState(() => _publishing = true);
    try {
      final propertyId =
          _createdPropertyId ??
          await _propertyService.create({
            'title': _title.text.trim(),
            'description': _desc.text.trim(),
            'type': _type == 'commercial' ? 'office' : _type,
            'transactionType': _mode,
            'price': double.parse(_price.text.replaceAll(' ', '')),
            'surface': int.parse(_surface.text),
            'land': int.tryParse(_land.text) ?? 0,
            if (_beds != null) 'rooms': _beds,
            if (_beds != null) 'bedrooms': _beds,
            if (_baths != null) 'bathrooms': _baths,
            'city': city,
            'address': _address.text.trim(),
            if (_locationSelected && _lat != null && _lng != null)
              'location': {
                'type': 'Point',
                'coordinates': [_lng, _lat],
              },
          });
      _createdPropertyId = propertyId;

      if (_photos.isNotEmpty && !_imagesUploaded) {
        final existing = await _propertyService.fetchOne(propertyId);
        if (existing.images.isEmpty) {
          await _propertyService.uploadImages(
            propertyId,
            _photos.map((photo) => photo.file).toList(),
          );
        }
        _imagesUploaded = true;
      }

      final listing = await _propertyService.fetchOne(propertyId);
      AppStore.instance.cacheListing(listing);
      if (!mounted) return;
      _toast(
        'Annonce envoyée à l’administration. Elle sera visible après validation.',
      );
      context.go('/my-listings');
    } on DioException catch (error) {
      if (!mounted) return;
      final message =
          _createdPropertyId != null && _photos.isNotEmpty && !_imagesUploaded
          ? 'Annonce créée, mais les photos n’ont pas été envoyées. Appuyez sur Publier pour réessayer.'
          : apiError(error);
      _toast(message);
    } on FormatException catch (error) {
      if (!mounted) return;
      _toast(apiError(error));
    } finally {
      if (mounted) setState(() => _publishing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PremiumColors.background,
      appBar: AppBar(
        backgroundColor: PremiumColors.background,
        elevation: 0,
        surfaceTintColor: Colors.transparent,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_rounded),
          color: PremiumColors.primary,
          onPressed: () => context.canPop() ? context.pop() : context.go('/'),
        ),
        title: Text(
          'Publier une annonce',
          style: const TextStyle(
            color: PremiumColors.text,
            fontWeight: FontWeight.w700,
            fontSize: 18,
          ),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _PublishProgress(step: _step),
            const SizedBox(height: 20),
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 240),
              switchInCurve: Curves.easeOutCubic,
              switchOutCurve: Curves.easeInCubic,
              child: KeyedSubtree(
                key: ValueKey(_step),
                child: switch (_step) {
                  0 => _stepType(),
                  1 => _stepDetails(),
                  2 => _stepLocation(),
                  3 => _stepPhotos(),
                  _ => _stepRecap(),
                },
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: Container(
          padding: const EdgeInsets.fromLTRB(20, 12, 20, 16),
          decoration: const BoxDecoration(
            color: PremiumColors.surface,
            border: Border(top: BorderSide(color: PremiumColors.border)),
          ),
          child: Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: _publishing
                      ? null
                      : () {
                          if (_step == 0) {
                            context.canPop() ? context.pop() : context.go('/');
                          } else {
                            setState(() => _step--);
                          }
                        },
                  style: premiumOutlinedButtonStyle(),
                  child: const Text('Retour'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ElevatedButton(
                  onPressed: _publishing ? null : _next,
                  style: premiumPrimaryButtonStyle(),
                  child: _publishing
                      ? const SizedBox(
                          width: 20,
                          height: 20,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : Text(
                          _step == 4 ? 'Publier mon annonce' : 'Continuer',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _stepType() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Expanded(
              child: _transactionCard(
                mode: 'sale',
                title: 'Vente',
                description: 'Proposez votre bien à la vente.',
                icon: Icons.sell_outlined,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _transactionCard(
                mode: 'rent',
                title: 'Location',
                description: 'Trouvez le bon locataire.',
                icon: Icons.key_outlined,
              ),
            ),
          ],
        ),
      ],
    );
  }

  Widget _stepDetails() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PremiumCard(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _SectionLabel(
                title: 'Type de bien',
                subtitle: 'Choisissez la catégorie qui correspond le mieux.',
              ),
              const SizedBox(height: 14),
              LayoutBuilder(
                builder: (context, constraints) {
                  final width = (constraints.maxWidth - 10) / 2;
                  return Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: [
                      for (final item in const [
                        ('apartment', 'Appartement', Icons.apartment_rounded),
                        ('villa', 'Villa', Icons.villa_outlined),
                        ('land', 'Terrain', Icons.landscape_outlined),
                        (
                          'commercial',
                          'Local commercial',
                          Icons.storefront_outlined,
                        ),
                        ('office', 'Bureau', Icons.business_outlined),
                      ])
                        SizedBox(
                          width: width,
                          child: _propertyTypeCard(item.$1, item.$2, item.$3),
                        ),
                    ],
                  );
                },
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        PremiumCard(
          padding: const EdgeInsets.all(18),
          child: Column(
            children: [
              PremiumTextField(
                key: const ValueKey('publish-title'),
                controller: _title,
                label: 'Titre de l’annonce',
                icon: Icons.title_rounded,
                hint: 'Ex. Appartement lumineux au centre-ville',
                textCapitalization: TextCapitalization.sentences,
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: PremiumTextField(
                      key: const ValueKey('publish-price'),
                      controller: _price,
                      label: _mode == 'rent' ? 'Loyer (DT/mois)' : 'Prix (DT)',
                      icon: Icons.payments_outlined,
                      keyboardType: TextInputType.number,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: PremiumTextField(
                      key: const ValueKey('publish-surface'),
                      controller: _surface,
                      label: 'Surface (m²)',
                      icon: Icons.square_foot_rounded,
                      keyboardType: TextInputType.number,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              PremiumTextField(
                key: const ValueKey('publish-land'),
                controller: _land,
                label: 'Terrain (m², optionnel)',
                icon: Icons.landscape_outlined,
                keyboardType: TextInputType.number,
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: _counter(
                      'Chambres',
                      _beds,
                      (value) => setState(() => _beds = value),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: _counter(
                      'Salles de bain',
                      _baths,
                      (value) => setState(() => _baths = value),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              PremiumTextField(
                key: const ValueKey('publish-description'),
                controller: _desc,
                label: 'Description détaillée',
                icon: Icons.notes_rounded,
                hint: 'Décrivez les atouts et les équipements du bien.',
                minLines: 4,
                maxLines: 6,
                textCapitalization: TextCapitalization.sentences,
                textInputAction: TextInputAction.newline,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _stepLocation() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PremiumCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _SectionLabel(
                title: 'Où se trouve votre bien ?',
                subtitle:
                    'Une localisation précise aide les acheteurs à se projeter.',
              ),
              const SizedBox(height: 18),
              PremiumTextField(
                key: const ValueKey('location-address'),
                controller: _address,
                label: 'Adresse du bien',
                icon: Icons.home_outlined,
                hint: 'Rue, quartier ou repère',
                textCapitalization: TextCapitalization.words,
              ),
              const SizedBox(height: 14),
              Autocomplete<String>(
                initialValue: TextEditingValue(text: _city),
                optionsBuilder: (value) {
                  final query = value.text.trim().toLowerCase();
                  if (query.isEmpty) return const Iterable<String>.empty();
                  return _locationSuggestions.where(
                    (place) => place.toLowerCase().contains(query),
                  );
                },
                onSelected: (value) => _city = value,
                fieldViewBuilder:
                    (context, controller, focusNode, onSubmitted) =>
                        PremiumTextField(
                          key: const ValueKey('property-location-field'),
                          controller: controller,
                          label: 'Ville / Localisation',
                          icon: Icons.location_on_outlined,
                          hint: 'Entrez une ville ou une adresse',
                          textCapitalization: TextCapitalization.words,
                          focusNode: focusNode,
                          onChanged: (value) => _city = value,
                          onFieldSubmitted: (_) => onSubmitted(),
                        ),
              ),
              const SizedBox(height: 10),
              Text(
                'Saisissez librement une ville, un quartier ou une adresse.',
                style: const TextStyle(
                  color: PremiumColors.muted,
                  fontSize: 12,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        PremiumCard(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const _SectionLabel(
                title: 'Position sur la carte',
                subtitle:
                    'Facultatif · ajoutez un repère pour améliorer la précision.',
              ),
              const SizedBox(height: 8),
              TextButton.icon(
                onPressed: () => setState(() => _mapExpanded = !_mapExpanded),
                icon: Icon(
                  _mapExpanded
                      ? Icons.map_outlined
                      : Icons.add_location_alt_outlined,
                  color: PremiumColors.primary,
                ),
                label: Text(
                  _mapExpanded ? 'Masquer la carte' : 'Choisir sur la carte',
                  style: const TextStyle(
                    color: PremiumColors.primary,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              if (_mapExpanded) ...[
                const SizedBox(height: 6),
                _positionMap(),
                const SizedBox(height: 8),
                Text(
                  _locationSelected && _lat != null && _lng != null
                      ? 'Repère sélectionné · ${_lat!.toStringAsFixed(4)}, ${_lng!.toStringAsFixed(4)}'
                      : 'Touchez la carte pour choisir un emplacement.',
                  style: const TextStyle(
                    color: PremiumColors.muted,
                    fontSize: 12,
                  ),
                ),
              ],
            ],
          ),
        ),
      ],
    );
  }

  Widget _stepPhotos() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PremiumCard(
          padding: const EdgeInsets.all(18),
          child: Column(
            children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.symmetric(
                  horizontal: 18,
                  vertical: 24,
                ),
                decoration: BoxDecoration(
                  color: PremiumColors.blueTint,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: PremiumColors.primary.withValues(alpha: 0.18),
                  ),
                ),
                child: Column(
                  children: [
                    Container(
                      width: 58,
                      height: 58,
                      decoration: const BoxDecoration(
                        color: PremiumColors.surface,
                        shape: BoxShape.circle,
                      ),
                      child: const Icon(
                        Icons.add_photo_alternate_outlined,
                        color: PremiumColors.primary,
                        size: 28,
                      ),
                    ),
                    const SizedBox(height: 14),
                    const Text(
                      'Mettez votre bien en valeur',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: PremiumColors.text,
                        fontSize: 16,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      'Ajoutez jusqu’à 5 photos lumineuses et de bonne qualité.',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: PremiumColors.muted,
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: _photos.length >= 5
                                ? null
                                : () => _pickPhotos(camera: true),
                            icon: const Icon(Icons.photo_camera_outlined),
                            label: const Text('Caméra'),
                            style: premiumOutlinedButtonStyle(height: 48),
                          ),
                        ),
                        const SizedBox(width: 10),
                        Expanded(
                          child: ElevatedButton.icon(
                            onPressed: _photos.length >= 5
                                ? null
                                : () => _pickPhotos(),
                            icon: const Icon(Icons.photo_library_outlined),
                            label: const Text('Galerie'),
                            style: premiumPrimaryButtonStyle(height: 48),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  '${_photos.length} / 5 photos · JPEG, PNG ou WebP · 5 Mo max.',
                  style: const TextStyle(
                    color: PremiumColors.muted,
                    fontSize: 12,
                  ),
                ),
              ),
            ],
          ),
        ),
        if (_photos.isNotEmpty) const SizedBox(height: 14),
        LayoutBuilder(
          builder: (context, constraints) {
            final itemWidth = (constraints.maxWidth - 12) / 2;
            return _photos.isEmpty
                ? const SizedBox.shrink()
                : Wrap(
                    spacing: 12,
                    runSpacing: 12,
                    children: [
                      for (var i = 0; i < _photos.length; i++)
                        SizedBox(
                          width: itemWidth,
                          child: _photoTile(_photos[i], i),
                        ),
                    ],
                  );
          },
        ),
      ],
    );
  }

  Widget _positionMap() {
    final latitude = _lat;
    final longitude = _lng;
    return ClipRRect(
      borderRadius: BorderRadius.circular(16),
      child: SizedBox(
        height: 200,
        child: FlutterMap(
          options: MapOptions(
            initialCenter: latitude != null && longitude != null
                ? LatLng(latitude, longitude)
                : const LatLng(33.8869, 9.5370),
            initialZoom: latitude != null && longitude != null ? 13 : 6,
            onTap: (_, point) => setState(() {
              _lat = point.latitude;
              _lng = point.longitude;
              _locationSelected = true;
            }),
          ),
          children: [
            TileLayer(
              urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              userAgentPackageName: 'com.darimmo.app',
            ),
            MarkerLayer(
              markers: latitude != null && longitude != null
                  ? [
                      Marker(
                        point: LatLng(latitude, longitude),
                        width: 40,
                        height: 40,
                        child: const Icon(
                          Icons.location_on,
                          color: AppColors.primary,
                          size: 36,
                        ),
                      ),
                    ]
                  : const [],
            ),
          ],
        ),
      ),
    );
  }

  Widget _stepRecap() {
    final position = _locationSelected && _lat != null && _lng != null
        ? 'repère ${_lat!.toStringAsFixed(4)}, ${_lng!.toStringAsFixed(4)}'
        : 'position non définie';
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PremiumCard(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(18),
                child: SizedBox(
                  height: 190,
                  width: double.infinity,
                  child: _photos.isEmpty
                      ? ColoredBox(
                          color: PremiumColors.blueTint,
                          child: const Icon(
                            Icons.home_work_outlined,
                            color: PremiumColors.primary,
                            size: 52,
                          ),
                        )
                      : PageView.builder(
                          itemCount: _photos.length,
                          itemBuilder: (_, index) => Image.memory(
                            _photos[index].bytes,
                            fit: BoxFit.cover,
                          ),
                        ),
                ),
              ),
              const SizedBox(height: 16),
              Text(
                _price.text.trim().isEmpty
                    ? 'Prix à convenir'
                    : '${_price.text.trim()} DT${_mode == 'rent' ? ' / mois' : ''}',
                style: const TextStyle(
                  color: PremiumColors.orange,
                  fontSize: 22,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                _title.text.trim(),
                style: const TextStyle(
                  color: PremiumColors.text,
                  fontSize: 19,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  const Icon(
                    Icons.location_on_outlined,
                    color: PremiumColors.primary,
                    size: 18,
                  ),
                  const SizedBox(width: 5),
                  Expanded(
                    child: Text(
                      '${_address.text.trim()}, ${_city.trim()}',
                      style: const TextStyle(
                        color: PremiumColors.muted,
                        fontSize: 12,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: [
                  _specification(Icons.apartment_rounded, _label(_type)),
                  _specification(
                    Icons.square_foot_rounded,
                    '${_surface.text.trim()} m²',
                  ),
                  _specification(Icons.bed_outlined, '${_beds ?? 0} ch.'),
                  _specification(Icons.bathtub_outlined, '${_baths ?? 0} sdb'),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        _reviewSection(
          title: 'Type d’annonce',
          step: 0,
          child: Text(
            _mode == 'rent' ? 'Location' : 'Vente',
            style: const TextStyle(
              color: PremiumColors.text,
              fontWeight: FontWeight.w600,
            ),
          ),
        ),
        const SizedBox(height: 12),
        _reviewSection(
          title: 'Informations du bien',
          step: 1,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                _label(_type),
                style: const TextStyle(
                  color: PremiumColors.text,
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 6),
              Text(
                _desc.text.trim(),
                style: const TextStyle(
                  color: PremiumColors.muted,
                  height: 1.45,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        _reviewSection(
          title: 'Localisation',
          step: 2,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${_address.text.trim()}, ${_city.trim()}',
                style: const TextStyle(color: PremiumColors.text),
              ),
              const SizedBox(height: 5),
              Text(
                position,
                style: const TextStyle(
                  color: PremiumColors.muted,
                  fontSize: 12,
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        _reviewSection(
          title: 'Photos',
          step: 3,
          child: Text(
            '${_photos.length} photo(s) ajoutée(s)',
            style: const TextStyle(color: PremiumColors.text),
          ),
        ),
        const SizedBox(height: 16),
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: PremiumColors.blueTint,
            borderRadius: BorderRadius.circular(16),
          ),
          child: const Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                Icons.verified_user_outlined,
                color: PremiumColors.primary,
                size: 20,
              ),
              SizedBox(width: 10),
              Expanded(
                child: Text(
                  'Votre annonce sera visible après validation par notre équipe.',
                  style: TextStyle(
                    color: PremiumColors.text,
                    fontSize: 12,
                    height: 1.4,
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _reviewSection({
    required String title,
    required int step,
    required Widget child,
  }) {
    return PremiumCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  title,
                  style: const TextStyle(
                    color: PremiumColors.text,
                    fontSize: 15,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              TextButton.icon(
                onPressed: () => setState(() => _step = step),
                icon: const Icon(Icons.edit_outlined, size: 16),
                label: const Text('Modifier'),
                style: TextButton.styleFrom(
                  foregroundColor: PremiumColors.primary,
                  visualDensity: VisualDensity.compact,
                ),
              ),
            ],
          ),
          child,
        ],
      ),
    );
  }

  Widget _specification(IconData icon, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
        color: PremiumColors.blueTint,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 15, color: PremiumColors.primary),
          const SizedBox(width: 5),
          Text(
            label,
            style: const TextStyle(
              color: PremiumColors.text,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }

  String _label(String type) => switch (type) {
    'apartment' => 'Appartement',
    'villa' => 'Villa',
    'land' => 'Terrain',
    'commercial' => 'Local',
    'office' => 'Bureau',
    _ => type,
  };

  Widget _transactionCard({
    required String mode,
    required String title,
    required String description,
    required IconData icon,
  }) {
    final selected = _mode == mode;
    return Semantics(
      button: true,
      selected: selected,
      child: InkWell(
        onTap: () => setState(() => _mode = mode),
        borderRadius: BorderRadius.circular(22),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: selected ? PremiumColors.blueTint : PremiumColors.surface,
            borderRadius: BorderRadius.circular(22),
            border: Border.all(
              color: selected ? PremiumColors.primary : PremiumColors.border,
              width: selected ? 1.5 : 1,
            ),
            boxShadow: const [
              BoxShadow(
                color: Color(0x0815264B),
                blurRadius: 16,
                offset: Offset(0, 5),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(icon, color: PremiumColors.primary, size: 28),
              const SizedBox(height: 16),
              Text(
                title,
                style: const TextStyle(
                  color: PremiumColors.text,
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                description,
                style: const TextStyle(
                  color: PremiumColors.muted,
                  fontSize: 11,
                  height: 1.3,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _propertyTypeCard(String value, String label, IconData icon) {
    final selected = _type == value;
    return Semantics(
      button: true,
      selected: selected,
      child: InkWell(
        onTap: () => setState(() => _type = value),
        borderRadius: BorderRadius.circular(16),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 160),
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          decoration: BoxDecoration(
            color: selected ? PremiumColors.blueTint : PremiumColors.surface,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: selected ? PremiumColors.primary : PremiumColors.border,
              width: selected ? 1.5 : 1,
            ),
          ),
          child: Row(
            children: [
              Icon(icon, color: PremiumColors.primary, size: 20),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: PremiumColors.text,
                    fontSize: 12,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              if (selected)
                const Icon(
                  Icons.check_circle_rounded,
                  color: PremiumColors.primary,
                  size: 16,
                ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _counter(String label, int? value, ValueChanged<int?> onChanged) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            color: PremiumColors.muted,
            fontSize: 12,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 5),
        Row(
          children: [
            _counterButton(
              icon: Icons.remove_rounded,
              enabled: value != null && value > 0,
              onTap: () => onChanged(value! - 1),
            ),
            Expanded(
              child: Text(
                value?.toString() ?? '—',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: PremiumColors.text,
                  fontWeight: FontWeight.w700,
                  fontSize: 16,
                ),
              ),
            ),
            _counterButton(
              icon: Icons.add_rounded,
              enabled: true,
              onTap: () => onChanged((value ?? 0) + 1),
            ),
          ],
        ),
      ],
    );
  }

  Widget _counterButton({
    required IconData icon,
    required bool enabled,
    required VoidCallback onTap,
  }) {
    return IconButton(
      onPressed: enabled ? onTap : null,
      icon: Icon(icon, size: 18),
      color: PremiumColors.primary,
      disabledColor: PremiumColors.border,
      style: IconButton.styleFrom(
        backgroundColor: PremiumColors.blueTint,
        minimumSize: const Size(34, 34),
        padding: EdgeInsets.zero,
      ),
    );
  }

  Widget _photoTile(_PublishPhoto photo, int index) {
    return AspectRatio(
      aspectRatio: 1,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(12),
        child: Stack(
          fit: StackFit.expand,
          children: [
            Image.memory(photo.bytes, fit: BoxFit.cover),
            if (index == 0)
              Align(
                alignment: Alignment.topLeft,
                child: Container(
                  margin: const EdgeInsets.all(6),
                  padding: const EdgeInsets.symmetric(
                    horizontal: 6,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: const Text(
                    'Principale',
                    style: TextStyle(fontSize: 8, fontWeight: FontWeight.bold),
                  ),
                ),
              ),
            if (_createdPropertyId == null)
              Align(
                alignment: Alignment.topRight,
                child: IconButton(
                  tooltip: 'Supprimer la photo',
                  onPressed: () => setState(() => _photos.removeAt(index)),
                  icon: const Icon(Icons.close, color: Colors.white),
                  style: IconButton.styleFrom(
                    backgroundColor: Colors.black54,
                    minimumSize: const Size(30, 30),
                    padding: EdgeInsets.zero,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel({required this.title, required this.subtitle});

  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          title,
          style: const TextStyle(
            color: PremiumColors.text,
            fontSize: 15,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          subtitle,
          style: const TextStyle(
            color: PremiumColors.muted,
            fontSize: 12,
            height: 1.35,
          ),
        ),
      ],
    );
  }
}

class _PublishProgress extends StatelessWidget {
  const _PublishProgress({required this.step});

  final int step;

  static const titles = [
    'Type d’annonce',
    'Informations du bien',
    'Localisation',
    'Photos',
    'Récapitulatif',
  ];

  static const _shortTitles = ['Type', 'Bien', 'Lieu', 'Photos', 'Résumé'];
  static const _descriptions = [
    'Choisissez comment vous souhaitez proposer votre bien.',
    'Présentez les caractéristiques essentielles de votre annonce.',
    'Indiquez où se trouve le bien et ajoutez un repère si vous le souhaitez.',
    'Ajoutez quelques images pour attirer l’attention.',
    'Vérifiez les informations avant la publication.',
  ];

  @override
  Widget build(BuildContext context) {
    return PremiumCard(
      padding: const EdgeInsets.all(18),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              for (var index = 0; index < titles.length; index++) ...[
                if (index > 0)
                  Expanded(
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 220),
                      height: 2,
                      color: index <= step
                          ? PremiumColors.primary
                          : PremiumColors.border,
                    ),
                  ),
                AnimatedContainer(
                  duration: const Duration(milliseconds: 220),
                  width: 30,
                  height: 30,
                  decoration: BoxDecoration(
                    color: index <= step
                        ? PremiumColors.primary
                        : PremiumColors.surface,
                    shape: BoxShape.circle,
                    border: Border.all(
                      color: index <= step
                          ? PremiumColors.primary
                          : PremiumColors.border,
                    ),
                  ),
                  child: Center(
                    child: index < step
                        ? const Icon(
                            Icons.check_rounded,
                            color: Colors.white,
                            size: 16,
                          )
                        : Text(
                            '${index + 1}',
                            style: TextStyle(
                              color: index == step
                                  ? Colors.white
                                  : PremiumColors.muted,
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                  ),
                ),
              ],
            ],
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              for (var index = 0; index < _shortTitles.length; index++)
                Expanded(
                  child: Text(
                    _shortTitles[index],
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: index == step
                          ? PremiumColors.primary
                          : PremiumColors.muted,
                      fontSize: 9,
                      fontWeight: index == step
                          ? FontWeight.w700
                          : FontWeight.w500,
                    ),
                  ),
                ),
            ],
          ),
          const SizedBox(height: 17),
          Text(
            'ÉTAPE ${step + 1} SUR ${titles.length}',
            style: const TextStyle(
              color: PremiumColors.primary,
              fontSize: 10,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.8,
            ),
          ),
          const SizedBox(height: 5),
          AnimatedSwitcher(
            duration: const Duration(milliseconds: 180),
            child: Column(
              key: ValueKey(step),
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  titles[step],
                  style: const TextStyle(
                    color: PremiumColors.text,
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  _descriptions[step],
                  style: const TextStyle(
                    color: PremiumColors.muted,
                    fontSize: 12,
                    height: 1.35,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
