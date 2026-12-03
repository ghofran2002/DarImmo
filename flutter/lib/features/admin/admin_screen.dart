import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/api_client.dart';
import '../../core/widgets/property_image.dart';
import '../auth/auth_service.dart';
import 'admin_user_service.dart';

// ==========================================
// ADMIN SCREEN PRINCIPAL
// ==========================================
class AdminScreen extends StatefulWidget {
  const AdminScreen({super.key});
  @override
  State<AdminScreen> createState() => _AdminScreenState();
}

class _AdminScreenState extends State<AdminScreen> {
  int _currentIndex = 0;
  final _dashboardKey = GlobalKey<_DashboardTabState>();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0B1121),
      body: SafeArea(
        child: IndexedStack(
          index: _currentIndex,
          children: [
            _DashboardTab(key: _dashboardKey),
            const _AnnoncesTab(),
            const _UtilisateursTab(),
          ],
        ),
      ),
      bottomNavigationBar: BottomNavigationBar(
        backgroundColor: const Color(0xFF0B1121),
        selectedItemColor: const Color(0xFF14B8A6),
        unselectedItemColor: Colors.white54,
        currentIndex: _currentIndex,
        onTap: (i) {
          if (i == 0 && _currentIndex != 0) {
            _dashboardKey.currentState?._refresh();
          }
          setState(() => _currentIndex = i);
        },
        type: BottomNavigationBarType.fixed,
        items: const [
          BottomNavigationBarItem(
            icon: Icon(Icons.dashboard),
            label: 'Tableau',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.home_outlined),
            label: 'Annonces',
          ),
          BottomNavigationBarItem(
            icon: Icon(Icons.people_outline),
            label: 'Utilisateurs',
          ),
        ],
      ),
    );
  }
}

// ==========================================
// ONGLET 1 : TABLEAU DE BORD
// ==========================================
class _DashboardTab extends StatefulWidget {
  const _DashboardTab({super.key});

  @override
  State<_DashboardTab> createState() => _DashboardTabState();
}

class _DashboardTabState extends State<_DashboardTab> {
  final _service = AdminUserService();
  late Future<AdminDashboard> _dashboard;
  String? _processingId;

  @override
  void initState() {
    super.initState();
    _refresh();
  }

  void _refresh() {
      setState(() {
        _dashboard = _service.fetchDashboard();
      });
  }

  Future<void> _moderate(AdminProperty property, bool approved) async {
    setState(() => _processingId = property.id);
    try {
      await _service.setPropertyStatus(property.id, approved: approved);
      if (!mounted) return;
      setState(() {
        _processingId = null;
        _dashboard = _service.fetchDashboard();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(approved ? 'Annonce approuvée' : 'Annonce refusée'),
        ),
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _processingId = null);
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(apiError(error))));
    }
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _header(context, 'Espace administrateur', 'Tableau de bord'),
          const SizedBox(height: 20),
          FutureBuilder<AdminDashboard>(
            future: _dashboard,
            builder: (context, snapshot) {
              if (snapshot.hasError) {
                return Center(
                  child: Column(
                    children: [
                      Text(
                        apiError(snapshot.error!),
                        style: const TextStyle(color: Colors.white70),
                      ),
                      TextButton(
                        onPressed: () {
                          setState(() {
                            _dashboard = _service.fetchDashboard();
                          });
                        },
                        child: const Text('Réessayer'),
                      ),
                    ],
                  ),
                );
              }
              if (!snapshot.hasData) {
                return const Center(child: CircularProgressIndicator());
              }

              final dashboard = snapshot.data!;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      _statCard('Utilisateurs', '${dashboard.userCount}'),
                      const SizedBox(width: 12),
                      _statCard('Annonces actives', '${dashboard.activeCount}'),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      _statCard(
                        'À valider',
                        '${dashboard.pendingCount}',
                        color: const Color(0xFF14B8A6),
                      ),
                      const SizedBox(width: 12),
                      _statCard(
                        'Refusées',
                        '${dashboard.rejectedCount}',
                        color: const Color(0xFFF87171),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),
                  Text(
                    'Annonces à valider',
                    style: GoogleFonts.poppins(
                      fontSize: 18,
                      fontWeight: FontWeight.w600,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 12),
                  if (dashboard.pendingProperties.isEmpty)
                    const Text(
                      'Aucune annonce en attente',
                      style: TextStyle(color: Colors.white54),
                    ),
                  ...dashboard.pendingProperties.map(
                    (property) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: _annonceCard(
                        context,
                        property,
                        onModerate: _moderate,
                        isProcessing: _processingId == property.id,
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }
}

// ==========================================
// ONGLET 2 : ANNONCES
// ==========================================
class _AnnoncesTab extends StatefulWidget {
  const _AnnoncesTab();
  @override
  State<_AnnoncesTab> createState() => _AnnoncesTabState();
}

class _AnnoncesTabState extends State<_AnnoncesTab> {
  final _service = AdminUserService();
  String _filter = 'all';
  late Future<List<AdminProperty>> _properties;
  String? _processingId;

  @override
  void initState() {
    super.initState();
    _properties = _loadProperties();
  }

  Future<List<AdminProperty>> _loadProperties() =>
      _service.fetchProperties(status: _filter == 'all' ? null : _filter);

  void _changeFilter(String value) {
    setState(() {
      _filter = value;
      _properties = _loadProperties();
    });
  }

  Future<void> _moderate(AdminProperty property, bool approved) async {
    setState(() => _processingId = property.id);
    try {
      await _service.setPropertyStatus(property.id, approved: approved);
      if (!mounted) return;
      setState(() {
        _processingId = null;
        _properties = _loadProperties();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(approved ? 'Annonce approuvée' : 'Annonce refusée'),
        ),
      );
    } catch (error) {
      if (!mounted) return;
      setState(() => _processingId = null);
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(apiError(error))));
    }
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _header(context, 'Espace administrateur', 'Annonces'),
          const SizedBox(height: 20),
          // Filtres
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: [
                _filterChip('Toutes', 'all'),
                const SizedBox(width: 8),
                _filterChip('En attente', 'pending'),
                const SizedBox(width: 8),
                _filterChip('Actives', 'approved'),
                const SizedBox(width: 8),
                _filterChip('Refusées', 'rejected'),
              ],
            ),
          ),
          const SizedBox(height: 20),
          FutureBuilder<List<AdminProperty>>(
            future: _properties,
            builder: (context, snapshot) {
              if (snapshot.hasError) {
                return Center(
                  child: Column(
                    children: [
                      Text(
                        apiError(snapshot.error!),
                        style: const TextStyle(color: Colors.white70),
                      ),
                      TextButton(
                        onPressed: () =>
                            setState(() {
                              _properties = _loadProperties();
                            }),
                        child: const Text('Réessayer'),
                      ),
                    ],
                  ),
                );
              }
              if (!snapshot.hasData) {
                return const Center(child: CircularProgressIndicator());
              }

              final properties = snapshot.data!;
              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '${properties.length} annonce${properties.length > 1 ? 's' : ''}',
                    style: const TextStyle(color: Colors.white54, fontSize: 13),
                  ),
                  const SizedBox(height: 12),
                  if (properties.isEmpty)
                    const Center(
                      child: Padding(
                        padding: EdgeInsets.all(24),
                        child: Text(
                          'Aucune annonce',
                          style: TextStyle(color: Colors.white54),
                        ),
                      ),
                    ),
                  ...properties.map(
                    (property) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: _annonceCard(
                        context,
                        property,
                        onModerate: _moderate,
                        isProcessing: _processingId == property.id,
                      ),
                    ),
                  ),
                ],
              );
            },
          ),
        ],
      ),
    );
  }

  Widget _filterChip(String label, String value) {
    final selected = _filter == value;
    return GestureDetector(
      onTap: () => _changeFilter(value),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFF14B8A6) : const Color(0xFF131C2F),
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: selected ? const Color(0xFF14B8A6) : Colors.white24,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            color: selected ? Colors.white : Colors.white70,
            fontWeight: FontWeight.w600,
            fontSize: 13,
          ),
        ),
      ),
    );
  }
}

// ==========================================
// ONGLET 3 : UTILISATEURS
// ==========================================
class _UtilisateursTab extends StatefulWidget {
  const _UtilisateursTab();
  @override
  State<_UtilisateursTab> createState() => _UtilisateursTabState();
}

class _UtilisateursTabState extends State<_UtilisateursTab> {
  final _search = TextEditingController();
  final _service = AdminUserService();
  List<AdminUser> _users = [];
  final Set<String> _deletingUserIds = {};
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _loadUsers();
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  Future<void> _loadUsers() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final users = await _service.fetchUsers();
      if (!mounted) return;
      setState(() {
        _users = users;
        _loading = false;
      });
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _error = apiError(error);
        _loading = false;
      });
    }
  }

  Future<void> _showUserProfile(AdminUser user) async {
    try {
      final details = await _service.fetchUser(user.id);
      if (!mounted) return;
      showDialog<void>(
        context: context,
        builder: (dialogContext) => AlertDialog(
          title: Text(details.name),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _profileLine('Email', details.email),
              _profileLine(
                'Téléphone',
                details.phone.isEmpty ? 'Non renseigné' : details.phone,
              ),
              _profileLine('Rôle', details.role),
              _profileLine(
                'Inscription',
                details.createdAt == null
                    ? 'Non disponible'
                    : MaterialLocalizations.of(
                        context,
                      ).formatShortDate(details.createdAt!.toLocal()),
              ),
              _profileLine('Annonces', details.propertyCount.toString()),
              _profileLine('Favoris', details.favoriteCount.toString()),
              _profileLine('État', details.isBlocked ? 'Bloqué' : 'Actif'),
            ],
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Fermer'),
            ),
          ],
        ),
      );
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(apiError(error))));
    }
  }

  Widget _profileLine(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Text('$label : $value'),
    );
  }

  Future<void> _toggleBlock(AdminUser user) async {
    final block = !user.isBlocked;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: Text(
          block ? 'Bloquer cet utilisateur ?' : 'Débloquer cet utilisateur ?',
        ),
        content: Text(
          block
              ? '${user.name} ne pourra plus se connecter ni utiliser les routes protégées.'
              : '${user.name} pourra de nouveau se connecter.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(dialogContext, true),
            child: Text(block ? 'Bloquer' : 'Débloquer'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;
    try {
      final updated = await _service.setBlocked(user.id, block);
      if (!mounted) return;
      setState(() {
        _users = _users
            .map((item) => item.id == updated.id ? updated : item)
            .toList();
      });
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(block ? 'Utilisateur bloqué' : 'Utilisateur débloqué'),
        ),
      );
    } catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(apiError(error))));
    }
  }

  Future<void> _deleteUser(AdminUser user) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Supprimer ce compte ?'),
        content: Text(
          'Le compte de ${user.name}, ses annonces et les données associées '
          '(favoris, conversations et notifications) seront supprimés. '
          'Cette action est irréversible.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Annuler'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: const Color(0xFFDC2626),
            ),
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('Supprimer'),
          ),
        ],
      ),
    );
    if (confirmed != true) return;

    setState(() {
      _deletingUserIds.add(user.id);
    });
    try {
      await _service.deleteUser(user.id);
      if (!mounted) return;
      setState(() {
        _users.removeWhere((item) => item.id == user.id);
        _deletingUserIds.remove(user.id);
      });
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Compte supprimé')));
    } catch (error) {
      if (!mounted) return;
      setState(() {
        _deletingUserIds.remove(user.id);
      });
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text(apiError(error))));
    }
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _users
        .where(
          (u) =>
              u.name.toLowerCase().contains(_search.text.toLowerCase()) ||
              u.email.toLowerCase().contains(_search.text.toLowerCase()),
        )
        .toList();

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _header(context, 'Espace administrateur', 'Utilisateurs'),
          const SizedBox(height: 20),
          // Barre de recherche
          TextField(
            controller: _search,
            onChanged: (_) => setState(() {}),
            style: const TextStyle(color: Colors.white),
            decoration: InputDecoration(
              hintText: 'Rechercher un utilisateur...',
              hintStyle: const TextStyle(color: Colors.white30),
              prefixIcon: const Icon(
                Icons.search,
                color: Colors.white54,
                size: 20,
              ),
              filled: true,
              fillColor: const Color(0xFF131C2F),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(12),
                borderSide: BorderSide.none,
              ),
            ),
          ),
          const SizedBox(height: 16),
          if (_loading)
            const Center(
              child: Padding(
                padding: EdgeInsets.all(32),
                child: CircularProgressIndicator(),
              ),
            )
          else if (_error != null)
            Center(
              child: Column(
                children: [
                  Text(_error!, style: const TextStyle(color: Colors.white70)),
                  TextButton(
                    onPressed: _loadUsers,
                    child: const Text('Réessayer'),
                  ),
                ],
              ),
            )
          else ...[
            Text(
              '${filtered.length} utilisateur${filtered.length > 1 ? 's' : ''}',
              style: const TextStyle(color: Colors.white54, fontSize: 13),
            ),
            const SizedBox(height: 12),
            if (filtered.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Text(
                    'Aucun utilisateur trouvé',
                    style: TextStyle(color: Colors.white54),
                  ),
                ),
              ),
            ...filtered.map(
              (user) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: _userTile(user),
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _userTile(AdminUser user) {
    final initials = user.name
        .trim()
        .split(RegExp(r'\s+'))
        .where((part) => part.isNotEmpty)
        .take(2)
        .map((part) => part[0].toUpperCase())
        .join();
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF131C2F),
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          CircleAvatar(
            radius: 22,
            backgroundColor: const Color(0xFF1E3A8A),
            child: Text(
              initials.isEmpty ? '?' : initials,
              style: const TextStyle(
                color: Colors.white,
                fontWeight: FontWeight.bold,
                fontSize: 13,
              ),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user.name,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  user.email,
                  style: const TextStyle(color: Colors.white54, fontSize: 12),
                ),
                if (user.isBlocked)
                  const Padding(
                    padding: EdgeInsets.only(top: 5),
                    child: Text(
                      'Bloqué',
                      style: TextStyle(
                        color: Color(0xFFF87171),
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          PopupMenuButton<String>(
            enabled: !_deletingUserIds.contains(user.id),
            icon: const Icon(Icons.more_vert, color: Colors.white54, size: 20),
            color: const Color(0xFF131C2F),
            onSelected: (value) {
              if (value == 'profile') _showUserProfile(user);
              if (value == 'block') _toggleBlock(user);
              if (value == 'delete') _deleteUser(user);
            },
            itemBuilder: (_) => [
              const PopupMenuItem(
                value: 'profile',
                child: Text(
                  'Voir profil',
                  style: TextStyle(color: Colors.white),
                ),
              ),
              if (user.role != 'admin')
                PopupMenuItem(
                  value: 'block',
                  child: Text(
                    user.isBlocked ? 'Débloquer' : 'Bloquer',
                    style: const TextStyle(color: Color(0xFFF87171)),
                  ),
                ),
              if (user.role != 'admin')
                const PopupMenuItem(
                  value: 'delete',
                  child: Text(
                    'Supprimer le compte',
                    style: TextStyle(color: Color(0xFFF87171)),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}

// ==========================================
// WIDGETS PARTAGÉS
// ==========================================
Widget _header(BuildContext context, String subtitle, String title) {
  return Row(
    mainAxisAlignment: MainAxisAlignment.spaceBetween,
    children: [
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            subtitle,
            style: const TextStyle(color: Colors.white54, fontSize: 12),
          ),
          Text(
            title,
            style: GoogleFonts.poppins(
              color: Colors.white,
              fontSize: 22,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
      IconButton(
        icon: const Icon(Icons.logout, color: Colors.white),
        onPressed: () async {
          await AuthService().logout();
          if (context.mounted) context.go('/admin-login');
        },
      ),
    ],
  );
}

Widget _statCard(String title, String value, {Color color = Colors.white}) {
  return Expanded(
    child: Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xFF131C2F),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(color: Colors.white54, fontSize: 13),
          ),
          const SizedBox(height: 12),
          Text(
            value,
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.bold,
              color: color,
            ),
          ),
        ],
      ),
    ),
  );
}

Widget _annonceCard(
  BuildContext context,
  AdminProperty property, {
  Future<void> Function(AdminProperty property, bool approved)? onModerate,
  bool isProcessing = false,
}) {
  final isPending = property.status == 'pending';
  return Container(
    padding: const EdgeInsets.all(12),
    decoration: BoxDecoration(
      color: const Color(0xFF131C2F),
      borderRadius: BorderRadius.circular(16),
    ),
    child: Column(
      children: [
        Row(
          children: [
            ClipRRect(
              borderRadius: BorderRadius.circular(12),
              child: SizedBox(
                width: 60,
                height: 60,
                child: property.imageUrl == null
                    ? Container(
                        color: const Color(0xFF1E3A8A),
                        child: const Icon(
                          Icons.home_work_outlined,
                          color: Colors.white54,
                          size: 28,
                        ),
                      )
                    : PropertyImage(
                        url: property.imageUrl,
                        width: 60,
                        height: 60,
                        fit: BoxFit.cover,
                        placeholder: Container(
                          color: const Color(0xFF1E3A8A),
                          child: const Icon(
                            Icons.home_work_outlined,
                            color: Colors.white54,
                            size: 28,
                          ),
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
                    property.title,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    property.author.isEmpty
                        ? 'Propriétaire non renseigné'
                        : property.author,
                    style: const TextStyle(color: Colors.white54, fontSize: 12),
                  ),
                  const SizedBox(height: 6),
                  _statusBadge(property.status),
                ],
              ),
            ),
          ],
        ),
        if (isPending) ...[
          const SizedBox(height: 12),
          if (isProcessing)
            const Padding(
              padding: EdgeInsets.all(8),
              child: Center(child: CircularProgressIndicator()),
            )
          else
            Row(
              children: [
                Expanded(
                  child: ElevatedButton(
                    onPressed: onModerate == null
                        ? null
                        : () => onModerate(property, true),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(
                        0xFF14B8A6,
                      ).withValues(alpha: 0.2),
                      foregroundColor: const Color(0xFF14B8A6),
                      elevation: 0,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: const Text('Approuver'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: OutlinedButton(
                    onPressed: onModerate == null
                        ? null
                        : () => onModerate(property, false),
                    style: OutlinedButton.styleFrom(
                      foregroundColor: const Color(0xFFF87171),
                      side: const BorderSide(color: Color(0xFFF87171)),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(10),
                      ),
                    ),
                    child: const Text('Refuser'),
                  ),
                ),
              ],
            ),
        ],
      ],
    ),
  );
}

Widget _statusBadge(String status) {
  Color color;
  String label;
  switch (status) {
    case 'approved':
      color = const Color(0xFF14B8A6);
      label = 'Active';
      break;
    case 'rejected':
      color = const Color(0xFFF87171);
      label = 'Refusée';
      break;
    default:
      color = const Color(0xFFF59E0B);
      label = 'En attente';
  }
  return Container(
    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
    decoration: BoxDecoration(
      color: color.withValues(alpha: 0.15),
      borderRadius: BorderRadius.circular(6),
    ),
    child: Text(
      label,
      style: TextStyle(color: color, fontSize: 10, fontWeight: FontWeight.w600),
    ),
  );
}
