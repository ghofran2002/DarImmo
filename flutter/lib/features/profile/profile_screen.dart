import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';

import '../../core/api_client.dart';
import '../../core/app_localizations.dart';
import '../../core/store.dart';
import '../../core/theme.dart';
import '../../core/widgets/app_bottom_nav.dart';
import '../auth/auth_service.dart';
import 'edit_profile_screen.dart';

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  AuthUser? _profile;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    try {
      final profile = await AuthService().getProfile();
      if (!mounted) return;
      setState(() {
        _profile = profile;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  String get _name =>
      _profile?.name ??
      AppStore.instance.current?.name ??
      'Utilisateur DarImmo';

  String get _email =>
      _profile?.email ?? AppStore.instance.current?.email ?? '';

  String get _initials {
    final parts = _name.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty) return 'U';
    return parts.take(2).map((part) {
      return part.isEmpty ? '' : part.substring(0, 1).toUpperCase();
    }).join();
  }

  Future<void> _editProfile() async {
    final current = AppStore.instance.current;
    final profile =
        _profile ??
        AuthUser(
          id: current?.id ?? '',
          name: _name,
          email: _email,
          phone: current?.phone ?? '',
          role: current?.role ?? 'user',
        );
    final updated = await Navigator.of(context).push<AuthUser>(
      MaterialPageRoute(builder: (_) => EditProfileScreen(profile: profile)),
    );
    if (updated == null || !mounted) return;
    setState(() => _profile = updated);
    AppStore.instance.updateProfile(updated.name, updated.phone);
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(appText(context, 'Profil mis à jour'))),
    );
  }

  Future<void> _changePassword() async {
    final currentController = TextEditingController();
    final newController = TextEditingController();
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(appText(dialogContext, 'Changer le mot de passe')),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: currentController,
              obscureText: true,
              decoration: InputDecoration(
                labelText: appText(dialogContext, 'Mot de passe actuel'),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: newController,
              obscureText: true,
              decoration: InputDecoration(
                labelText: appText(dialogContext, 'Nouveau mot de passe'),
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: Text(appText(dialogContext, 'Annuler')),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text(appText(dialogContext, 'Modifier')),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      await AuthService().changePassword(
        currentPassword: currentController.text,
        newPassword: newController.text,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(appText(context, 'Mot de passe modifié'))),
        );
      }
    } catch (error) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(apiError(error))));
      }
    } finally {
      currentController.dispose();
      newController.dispose();
    }
  }

  Future<void> _logout() async {
    await AuthService().logout();
    AppStore.instance.logout();
    if (mounted) context.go('/login');
  }

  void _showMyListings() {
    final mine = AppStore.instance.mine;
    showModalBottomSheet<void>(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              appText(context, 'Mes annonces'),
              style: GoogleFonts.poppins(
                fontSize: 18,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 12),
            if (mine.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: 24),
                child: Center(
                  child: Text(appText(context, 'Aucune annonce publiée')),
                ),
              )
            else
              ...mine
                  .take(5)
                  .map(
                    (listing) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(
                        listing.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      subtitle: Text(listing.priceLabel),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () {
                        Navigator.pop(context);
                        context.push('/detail/${listing.id}');
                      },
                    ),
                  ),
          ],
        ),
      ),
    );
  }

  void _showLanguage() {
    showModalBottomSheet<void>(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              title: const Text('Français'),
              trailing: AppStore.instance.language == 'Français'
                  ? const Icon(Icons.check, color: AppColors.primary)
                  : null,
              onTap: () {
                AppStore.instance.setLanguage('Français');
                Navigator.pop(context);
                setState(() {});
              },
            ),
            ListTile(
              title: const Text('English'),
              trailing: AppStore.instance.language == 'English'
                  ? const Icon(Icons.check, color: AppColors.primary)
                  : null,
              onTap: () {
                AppStore.instance.setLanguage('English');
                Navigator.pop(context);
                setState(() {});
              },
            ),
            ListTile(
              title: const Text('العربية'),
              trailing: AppStore.instance.language == 'العربية'
                  ? const Icon(Icons.check, color: AppColors.primary)
                  : null,
              onTap: () {
                AppStore.instance.setLanguage('العربية');
                Navigator.pop(context);
                setState(() {});
              },
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final store = AppStore.instance;
    return Scaffold(
      backgroundColor: Ui.bg,
      bottomNavigationBar: const AppBottomNav(index: 4),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                appText(context, 'Profil'),
                style: GoogleFonts.poppins(
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 20),
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Ui.card,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: Ui.line),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 60,
                      height: 60,
                      decoration: const BoxDecoration(
                        color: AppColors.primary,
                        shape: BoxShape.circle,
                      ),
                      alignment: Alignment.center,
                      child: _loading
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: Colors.white,
                              ),
                            )
                          : Text(
                              _initials,
                              style: const TextStyle(
                                color: Colors.white,
                                fontWeight: FontWeight.bold,
                                fontSize: 20,
                              ),
                            ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _name,
                            style: const TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 16,
                            ),
                          ),
                          Text(
                            _email,
                            style: TextStyle(color: Ui.mute, fontSize: 12),
                          ),
                          const SizedBox(height: 4),
                          GestureDetector(
                            onTap: _editProfile,
                            child: Text(
                              appText(context, 'Modifier le profil'),
                              style: TextStyle(
                                color: AppColors.primary,
                                fontSize: 12,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  Expanded(
                    child: _statBox(
                      '${store.mine.length}',
                      appText(context, 'Annonces'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _statBox(
                      '${store.favorites.length}',
                      appText(context, 'Favoris'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _statBox(
                      '${store.conversationCount}',
                      appText(context, 'Conversations'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 24),
              _menuItem(
                Icons.home_outlined,
                appText(context, 'Mes annonces'),
                _showMyListings,
              ),
              const Divider(height: 1, indent: 50),
              _menuItem(
                Icons.favorite_border,
                appText(context, 'Mes favoris'),
                () => context.push('/favorites'),
              ),
              const Divider(height: 1, indent: 50),
              _menuItem(
                Icons.notifications_none,
                appText(context, 'Notifications'),
                () => context.push('/notifications'),
              ),
              const Divider(height: 1, indent: 50),
              _menuItem(
                Icons.language,
                appText(context, 'Langue'),
                _showLanguage,
                trailing: Text(
                  store.language,
                  style: const TextStyle(color: Colors.grey),
                ),
              ),
              const Divider(height: 1, indent: 50),
              _menuItem(
                Icons.dark_mode_outlined,
                appText(context, 'Mode sombre'),
                () {
                  store.setDark(!store.dark);
                  setState(() {});
                },
                trailing: Switch(
                  value: store.dark,
                  onChanged: (value) {
                    store.setDark(value);
                    setState(() {});
                  },
                  activeThumbColor: AppColors.teal,
                ),
              ),
              const Divider(height: 1, indent: 50),
              _menuItem(
                Icons.lock_outline,
                appText(context, 'Changer le mot de passe'),
                _changePassword,
              ),
              const SizedBox(height: 24),
              Container(
                width: double.infinity,
                decoration: BoxDecoration(
                  border: Border.all(color: Colors.red.shade200),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: TextButton(
                  onPressed: _logout,
                  child: Text(
                    appText(context, 'Se déconnecter'),
                    style: TextStyle(
                      color: Colors.red,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _statBox(String value, String label) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 16),
      decoration: BoxDecoration(
        color: Ui.card,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Ui.line),
      ),
      child: Column(
        children: [
          Text(
            value,
            style: TextStyle(
              color: Ui.ink,
              fontWeight: FontWeight.bold,
              fontSize: 20,
            ),
          ),
          const SizedBox(height: 4),
          Text(label, style: TextStyle(color: Ui.mute, fontSize: 11)),
        ],
      ),
    );
  }

  Widget _menuItem(
    IconData icon,
    String title,
    VoidCallback onTap, {
    Widget? trailing,
  }) {
    return ListTile(
      leading: Icon(icon, color: AppColors.primary, size: 22),
      title: Text(
        title,
        style: TextStyle(
          color: Ui.ink,
          fontWeight: FontWeight.w500,
          fontSize: 14,
        ),
      ),
      trailing: trailing ?? const Icon(Icons.chevron_right, color: Colors.grey),
      onTap: onTap,
      contentPadding: EdgeInsets.zero,
    );
  }
}
