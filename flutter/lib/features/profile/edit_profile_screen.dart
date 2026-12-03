import 'package:flutter/material.dart';

import '../../core/api_client.dart';
import '../../core/widgets/premium_components.dart';
import '../auth/auth_service.dart';

class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key, required this.profile});

  final AuthUser profile;

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _name;
  late final TextEditingController _email;
  late final TextEditingController _phone;
  late final TextEditingController _address;
  late final TextEditingController _city;
  late final TextEditingController _about;
  late String _avatar;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _name = TextEditingController(text: widget.profile.name);
    _email = TextEditingController(text: widget.profile.email);
    _phone = TextEditingController(text: widget.profile.phone);
    _address = TextEditingController(text: widget.profile.address);
    _city = TextEditingController(text: widget.profile.city);
    _about = TextEditingController(text: widget.profile.about);
    _avatar = widget.profile.avatar ?? '';
  }

  @override
  void dispose() {
    _name.dispose();
    _email.dispose();
    _phone.dispose();
    _address.dispose();
    _city.dispose();
    _about.dispose();
    super.dispose();
  }

  String get _initials {
    final parts = _name.text.trim().split(RegExp(r'\s+'));
    return parts
        .where((part) => part.isNotEmpty)
        .take(2)
        .map((part) => part[0].toUpperCase())
        .join();
  }

  Future<void> _editAvatar() async {
    final controller = TextEditingController(text: _avatar);
    try {
      final value = await showDialog<String>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(22),
          ),
          title: const Text('Photo de profil'),
          content: TextField(
            controller: controller,
            keyboardType: TextInputType.url,
            decoration: const InputDecoration(
              labelText: 'Lien vers votre photo',
              prefixIcon: Icon(Icons.link),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Annuler'),
            ),
            ElevatedButton(
              onPressed: () => Navigator.pop(dialogContext, controller.text),
              child: const Text('Utiliser cette photo'),
            ),
          ],
        ),
      );
      if (value == null || !mounted) return;
      final url = value.trim();
      if (url.isNotEmpty) {
        final uri = Uri.tryParse(url);
        if (uri == null ||
            !{'http', 'https'}.contains(uri.scheme) ||
            uri.host.isEmpty) {
          _showMessage('Saisissez un lien d’image valide.');
          return;
        }
      }
      setState(() => _avatar = url);
    } finally {
      controller.dispose();
    }
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _saving = true);
    try {
      final profile = await AuthService().updateProfile(
        name: _name.text.trim(),
        phone: _phone.text.trim(),
        address: _address.text.trim(),
        city: _city.text.trim(),
        about: _about.text.trim(),
        avatar: _avatar.trim().isEmpty ? null : _avatar.trim(),
      );
      if (mounted) Navigator.pop(context, profile);
    } catch (error) {
      if (mounted) _showMessage(apiError(error));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  void _showMessage(String message) {
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(message)));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: PremiumColors.background,
      body: SafeArea(
        bottom: false,
        child: Form(
          key: _formKey,
          child: CustomScrollView(
            slivers: [
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 12, 20, 28),
                sliver: SliverList(
                  delegate: SliverChildListDelegate([
                    Row(
                      children: [
                        IconButton(
                          onPressed: () => Navigator.pop(context),
                          icon: const Icon(Icons.arrow_back_rounded),
                          style: IconButton.styleFrom(
                            backgroundColor: PremiumColors.surface,
                            foregroundColor: PremiumColors.primary,
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Expanded(
                          child: Text(
                            'Modifier mon profil',
                            style: TextStyle(
                              color: PremiumColors.text,
                              fontSize: 20,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const Padding(
                      padding: EdgeInsets.only(left: 56, top: 2),
                      child: Text(
                        'Gérez vos informations personnelles',
                        style: TextStyle(
                          color: PremiumColors.muted,
                          fontSize: 13,
                        ),
                      ),
                    ),
                    const SizedBox(height: 24),
                    PremiumCard(
                      child: Column(
                        children: [
                          Stack(
                            clipBehavior: Clip.none,
                            children: [
                              CircleAvatar(
                                radius: 54,
                                backgroundColor: PremiumColors.blueTint,
                                child: ClipOval(
                                  child: SizedBox(
                                    width: 104,
                                    height: 104,
                                    child: AnimatedSwitcher(
                                      duration: const Duration(
                                        milliseconds: 220,
                                      ),
                                      child: _avatar.isEmpty
                                          ? _avatarPlaceholder(
                                              key: const ValueKey('avatar'),
                                            )
                                          : Image.network(
                                              _avatar,
                                              key: ValueKey(_avatar),
                                              fit: BoxFit.cover,
                                              errorBuilder: (_, _, _) =>
                                                  _avatarPlaceholder(
                                                    key: ValueKey(
                                                      'avatar-error-$_avatar',
                                                    ),
                                                  ),
                                            ),
                                    ),
                                  ),
                                ),
                              ),
                              Positioned(
                                right: 0,
                                bottom: 0,
                                child: Material(
                                  color: PremiumColors.primary,
                                  shape: const CircleBorder(),
                                  elevation: 3,
                                  child: IconButton(
                                    onPressed: _editAvatar,
                                    tooltip: 'Modifier la photo',
                                    icon: const Icon(
                                      Icons.camera_alt_outlined,
                                      color: Colors.white,
                                      size: 19,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 14),
                          Text(
                            _name.text,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              color: PremiumColors.text,
                              fontSize: 17,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            _email.text,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              color: PremiumColors.muted,
                              fontSize: 13,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 24),
                    const _SectionHeading(
                      title: 'Informations personnelles',
                      subtitle:
                          'Ces informations apparaîtront sur votre profil.',
                    ),
                    const SizedBox(height: 14),
                    PremiumCard(
                      child: Column(
                        children: [
                          PremiumTextField(
                            controller: _name,
                            label: 'Nom complet',
                            icon: Icons.person_outline_rounded,
                            textCapitalization: TextCapitalization.words,
                            onChanged: (_) => setState(() {}),
                            validator: (value) {
                              if ((value ?? '').trim().length < 2) {
                                return 'Saisissez au moins 2 caractères.';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 14),
                          PremiumTextField(
                            controller: _email,
                            label: 'Adresse e-mail',
                            icon: Icons.mail_outline_rounded,
                            keyboardType: TextInputType.emailAddress,
                            readOnly: true,
                          ),
                          const SizedBox(height: 14),
                          PremiumTextField(
                            controller: _phone,
                            label: 'Numéro de téléphone',
                            icon: Icons.phone_outlined,
                            keyboardType: TextInputType.phone,
                            validator: (value) {
                              final phone = (value ?? '').trim();
                              if (phone.isNotEmpty &&
                                  !RegExp(
                                    r'^\+?[0-9\s\-()]{8,15}$',
                                  ).hasMatch(phone)) {
                                return 'Vérifiez le numéro de téléphone.';
                              }
                              return null;
                            },
                          ),
                          const SizedBox(height: 14),
                          PremiumTextField(
                            controller: _address,
                            label: 'Adresse',
                            icon: Icons.home_outlined,
                            textCapitalization: TextCapitalization.words,
                          ),
                          const SizedBox(height: 14),
                          PremiumTextField(
                            controller: _city,
                            label: 'Ville',
                            icon: Icons.location_on_outlined,
                            textCapitalization: TextCapitalization.words,
                          ),
                          const SizedBox(height: 14),
                          PremiumTextField(
                            controller: _about,
                            label: 'Description / À propos',
                            icon: Icons.notes_rounded,
                            minLines: 3,
                            maxLines: 5,
                            textInputAction: TextInputAction.newline,
                          ),
                        ],
                      ),
                    ),
                  ]),
                ),
              ),
            ],
          ),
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
          child: ElevatedButton(
            onPressed: _saving ? null : _save,
            style: premiumPrimaryButtonStyle(height: 58),
            child: _saving
                ? const SizedBox(
                    width: 22,
                    height: 22,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : const Text('Enregistrer les modifications'),
          ),
        ),
      ),
    );
  }

  Widget _avatarPlaceholder({Key? key}) {
    return ColoredBox(
      key: key,
      color: PremiumColors.blueTint,
      child: Center(
        child: Text(
          _initials.isEmpty ? 'D' : _initials,
          style: const TextStyle(
            color: PremiumColors.primary,
            fontSize: 30,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }
}

class _SectionHeading extends StatelessWidget {
  const _SectionHeading({required this.title, required this.subtitle});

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
            fontSize: 17,
            fontWeight: FontWeight.w700,
          ),
        ),
        const SizedBox(height: 4),
        Text(
          subtitle,
          style: const TextStyle(color: PremiumColors.muted, fontSize: 12),
        ),
      ],
    );
  }
}
