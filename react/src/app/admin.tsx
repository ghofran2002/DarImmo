import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  approveListing,
  getAdminDashboard,
  getAdminListings,
  getAdminUserDetails,
  getAdminUsers,
  logout,
  refuseListing,
  setAdminUserBlocked,
  updatePassword,
} from '../api';
import type { AdminListing, AdminListingStatus, AdminUser } from '../api';
import { ListingImage } from '../components/ListingCard';
import { ThemeColors, useTheme, useThemeStyles } from '../theme-context';
import { formatListingPrice, I18nAlert as Alert, I18nText as Text, I18nTextInput as TextInput, useLanguage } from '../i18n';

type AdminTab = 'dashboard' | 'listings' | 'users';
type ListingFilter = 'all' | AdminListingStatus;

const tabs: { value: AdminTab; label: string }[] = [
  { value: 'dashboard', label: 'Tableau' },
  { value: 'listings', label: 'Annonces' },
  { value: 'users', label: 'Utilisateurs' },
];

function Stat({ label, value, color }: { label: string; value: number; color?: string }) {
  const { colors: C } = useTheme();
  const s = useThemeStyles(createStyles);
  return (
    <View style={s.stat}>
      <Text style={s.statLabel}>{label}</Text>
      <Text style={[s.statValue, { color: color ?? C.text }]}>{value}</Text>
    </View>
  );
}

function ListingCard({
  listing,
  busy,
  onDetails,
  onApprove,
  onReject,
}: {
  listing: AdminListing;
  busy: boolean;
  onDetails: () => void;
  onApprove?: () => void;
  onReject?: () => void;
}) {
  const { colors: C } = useTheme();
  const { language } = useLanguage();
  const s = useThemeStyles(createStyles);
  const statusLabel = {
    pending: 'En attente',
    approved: 'Active',
    rejected: 'Refusée',
  }[listing.status];
  const statusColor = {
    pending: C.orange,
    approved: C.teal,
    rejected: C.dangerText,
  }[listing.status];

  return (
    <View style={s.card}>
      <View style={s.itemTop}>
        <LinearGradient colors={listing.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.thumb}>
          <ListingImage
            uri={listing.images?.[0]}
            style={StyleSheet.absoluteFill}
            fallback={<Text style={s.thumbIcon}>⌂</Text>}
          />
        </LinearGradient>
        <View style={s.itemInfo}>
          <Text style={s.itemTitle} numberOfLines={2}>{listing.title}</Text>
          <Text style={s.itemMeta} numberOfLines={1}>Par {listing.ownerName} · {listing.place}</Text>
          <Text style={s.itemPrice}>{formatListingPrice(listing.priceNum, listing.mode, language)}</Text>
        </View>
      </View>
      <TouchableOpacity style={s.listingDetailsButton} onPress={onDetails}>
        <Text style={s.listingDetailsText}>Voir les détails</Text>
      </TouchableOpacity>
      <View style={s.listingFooter}>
        <Text style={[s.status, { color: statusColor, backgroundColor: `${statusColor}20` }]}>
          {statusLabel}
        </Text>
        {listing.status === 'pending' && (
          <View style={s.actions}>
            <TouchableOpacity style={s.approve} onPress={onApprove} disabled={busy}>
              {busy ? <ActivityIndicator color={C.bg} /> : <Text style={s.approveText}>Approuver</Text>}
            </TouchableOpacity>
            <TouchableOpacity style={s.refuse} onPress={onReject} disabled={busy}>
              <Text style={s.refuseText}>Refuser</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

export default function Admin() {
  const { colors: C } = useTheme();
  const { language } = useLanguage();
  const s = useThemeStyles(createStyles);
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [dashboard, setDashboard] = useState<Awaited<ReturnType<typeof getAdminDashboard>> | null>(null);
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [selectedListing, setSelectedListing] = useState<AdminListing | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [query, setQuery] = useState('');
  const [listingFilter, setListingFilter] = useState<ListingFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyListingId, setBusyListingId] = useState<string | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setDashboard(await getAdminDashboard());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger le tableau de bord.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadListings = useCallback(async () => {
    try {
      setListings(await getAdminListings());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les annonces.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      setUsers(await getAdminUsers());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les utilisateurs.');
    } finally {
      setLoading(false);
    }
  }, []);

  const reload = useCallback(() => {
    if (tab === 'dashboard') return loadDashboard();
    if (tab === 'listings') return loadListings();
    return loadUsers();
  }, [tab, loadDashboard, loadListings, loadUsers]);

  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    return reload();
  }, [reload]);

  useEffect(() => {
    let active = true;
    const loadCurrentTab = async () => {
      try {
        if (tab === 'dashboard') {
          const data = await getAdminDashboard();
          if (active) setDashboard(data);
        } else if (tab === 'listings') {
          const data = await getAdminListings();
          if (active) setListings(data);
        } else {
          const data = await getAdminUsers();
          if (active) setUsers(data);
        }
        if (active) setError(null);
      } catch (loadError) {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les données.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadCurrentTab();
    return () => {
      active = false;
    };
  }, [tab]);

  const filteredListings = useMemo(() => {
    const text = query.trim().toLowerCase();
    return listings.filter((listing) => {
      const matchesStatus = listingFilter === 'all' || listing.status === listingFilter;
      const matchesQuery =
        !text ||
        listing.title.toLowerCase().includes(text) ||
        listing.place.toLowerCase().includes(text) ||
        listing.ownerName.toLowerCase().includes(text);
      return matchesStatus && matchesQuery;
    });
  }, [listings, listingFilter, query]);

  const filteredUsers = useMemo(() => {
    const text = query.trim().toLowerCase();
    return users.filter((user) =>
      user.name.toLowerCase().includes(text) || user.email.toLowerCase().includes(text)
    );
  }, [users, query]);

  const updateListing = async (listing: AdminListing, status: 'approved' | 'rejected') => {
    setBusyListingId(listing.id);
    try {
      if (status === 'approved') await approveListing(listing.id);
      else await refuseListing(listing.id);
      if (tab === 'dashboard') {
        await loadDashboard();
      } else {
        setListings((current) =>
          current.map((item) => item.id === listing.id ? { ...item, status } : item)
        );
      }
    } catch (actionError) {
      Alert.alert('Action impossible', actionError instanceof Error ? actionError.message : 'Une erreur est survenue.');
    } finally {
      setBusyListingId(null);
    }
  };

  const confirmRefuse = (listing: AdminListing) => {
    Alert.alert('Refuser l’annonce ?', 'Le vendeur sera informé du refus.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Refuser', style: 'destructive', onPress: () => { void updateListing(listing, 'rejected'); } },
    ]);
  };

  const showUserDetails = async (user: AdminUser) => {
    try {
      const details = await getAdminUserDetails(user.id);
      const created = details.createdAt ? new Date(details.createdAt) : null;
      const locale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : 'ar-TN';
      const createdLabel = created && !Number.isNaN(created.getTime())
        ? created.toLocaleDateString(locale)
        : 'Non disponible';
      Alert.alert(
        details.name,
        `Email : ${details.email}\nTéléphone : ${details.phone || 'Non renseigné'}\nRôle : ${details.role}\nInscription : ${createdLabel}\nAnnonces : ${details.propertyCount}\nFavoris : ${details.favoriteCount}\nÉtat : ${details.isBlocked ? 'Bloqué' : 'Actif'}`,
      );
    } catch (detailsError) {
      Alert.alert('Profil indisponible', detailsError instanceof Error ? detailsError.message : 'Une erreur est survenue.');
    }
  };

  const toggleUserBlock = async (user: AdminUser) => {
    setBusyUserId(user.id);
    try {
      const updated = await setAdminUserBlocked(user.id, !user.isBlocked);
      setUsers((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (blockError) {
      Alert.alert('Action impossible', blockError instanceof Error ? blockError.message : 'Une erreur est survenue.');
    } finally {
      setBusyUserId(null);
    }
  };

  const confirmToggleUserBlock = (user: AdminUser) => {
    const blocked = !user.isBlocked;
    Alert.alert(
      blocked ? 'Bloquer cet utilisateur ?' : 'Débloquer cet utilisateur ?',
      blocked
        ? `${user.name} ne pourra plus se connecter.`
        : `${user.name} pourra de nouveau se connecter.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: blocked ? 'Bloquer' : 'Débloquer',
          style: blocked ? 'destructive' : 'default',
          onPress: () => { void toggleUserBlock(user); },
        },
      ],
    );
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      router.replace('/admin-login' as never);
    } catch (logoutError) {
      Alert.alert('Déconnexion impossible', logoutError instanceof Error ? logoutError.message : 'Une erreur est survenue.');
    } finally {
      setLoggingOut(false);
    }
  };

  const closePasswordModal = () => {
    if (savingPassword) return;
    setPasswordModalVisible(false);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const closeListingDetails = () => setSelectedListing(null);

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Champs manquants', 'Remplissez les trois champs du formulaire.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Mot de passe trop court', 'Le nouveau mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPassword === currentPassword) {
      Alert.alert('Mot de passe inchangé', 'Choisissez un mot de passe différent de l’actuel.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Confirmation incorrecte', 'Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setSavingPassword(true);
    try {
      await updatePassword(currentPassword, newPassword);
      setPasswordModalVisible(false);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      Alert.alert('Mot de passe modifié', 'Votre mot de passe a été mis à jour.');
    } catch (passwordError) {
      Alert.alert(
        'Modification impossible',
        passwordError instanceof Error ? passwordError.message : 'Une erreur est survenue.',
      );
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      <Modal
        visible={passwordModalVisible}
        transparent
        animationType="fade"
        onRequestClose={closePasswordModal}
      >
        <KeyboardAvoidingView
          style={s.passwordOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView contentContainerStyle={s.passwordModalScroll} keyboardShouldPersistTaps="handled">
            <View style={s.passwordModal}>
              <Text style={s.passwordModalTitle}>Changer le mot de passe</Text>
              <Text style={s.passwordModalDescription}>
                Saisissez votre mot de passe actuel, puis choisissez-en un nouveau.
              </Text>

              <Text style={s.passwordLabel}>Mot de passe actuel</Text>
              <TextInput
                style={s.passwordInput}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Mot de passe actuel"
                placeholderTextColor={C.muted}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="password"
                editable={!savingPassword}
              />

              <Text style={s.passwordLabel}>Nouveau mot de passe</Text>
              <TextInput
                style={s.passwordInput}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="6 caractères minimum"
                placeholderTextColor={C.muted}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                editable={!savingPassword}
              />

              <Text style={s.passwordLabel}>Confirmer le nouveau mot de passe</Text>
              <TextInput
                style={s.passwordInput}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Répétez le nouveau mot de passe"
                placeholderTextColor={C.muted}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="newPassword"
                editable={!savingPassword}
              />

              <View style={s.passwordActions}>
                <TouchableOpacity
                  style={s.passwordCancel}
                  onPress={closePasswordModal}
                  disabled={savingPassword}
                >
                  <Text style={s.passwordCancelText}>Annuler</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={s.passwordSubmit}
                  onPress={() => { void handlePasswordChange(); }}
                  disabled={savingPassword}
                >
                  {savingPassword
                    ? <ActivityIndicator color={C.bg} />
                    : <Text style={s.passwordSubmitText}>Enregistrer</Text>}
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={selectedListing !== null}
        transparent
        animationType="slide"
        onRequestClose={closeListingDetails}
      >
        <View style={s.listingDetailsOverlay}>
          <View style={s.listingDetailsModal}>
            {selectedListing && (
              <ScrollView contentContainerStyle={s.listingDetailsContent}>
                <View style={s.listingDetailsHeader}>
                  <Text style={s.listingDetailsTitle}>Détails de l’annonce</Text>
                  <TouchableOpacity style={s.listingDetailsClose} onPress={closeListingDetails}>
                    <Text style={s.listingDetailsCloseText}>×</Text>
                  </TouchableOpacity>
                </View>
                <View style={[s.listingHero, { backgroundColor: selectedListing.colors[0] }]}>
                  <ListingImage
                    uri={selectedListing.images?.[0]}
                    style={StyleSheet.absoluteFill}
                    fallback={<Text style={s.thumbIcon}>⌂</Text>}
                  />
                </View>
                <Text style={s.listingDetailsName}>{selectedListing.title}</Text>
                <Text style={s.listingDetailsPrice}>
                  {formatListingPrice(selectedListing.priceNum, selectedListing.mode, language)}
                </Text>
                <View style={s.listingDetailsRows}>
                  {[
                    ['Vendeur', selectedListing.ownerName],
                    ['Ville / quartier', selectedListing.place],
                    ...(selectedListing.address !== selectedListing.place ? [['Adresse', selectedListing.address]] : []),
                    ['Type', selectedListing.type],
                    ['Transaction', selectedListing.mode],
                    ...(selectedListing.ch > 0 ? [['Chambres', String(selectedListing.ch)]] : []),
                    ...(selectedListing.sdb > 0 ? [['Salles de bain', String(selectedListing.sdb)]] : []),
                    ['Surface', `${selectedListing.m2} m²`],
                    ['Statut', selectedListing.status],
                  ].map(([label, value]) => (
                    <View key={label} style={s.listingDetailsRow}>
                      <Text style={s.listingDetailsLabel}>{label}</Text>
                      <Text style={s.listingDetailsValue}>{value}</Text>
                    </View>
                  ))}
                </View>
                {!!selectedListing.description.trim() && (
                  <>
                    <Text style={s.listingDetailsSection}>Description</Text>
                    <Text style={s.listingDetailsDescription}>{selectedListing.description}</Text>
                  </>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      <ScrollView
        contentContainerStyle={s.content}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={C.teal} />}
      >
        <View style={s.headRow}>
          <View>
            <Text style={s.kicker}>Espace administrateur</Text>
            <Text style={s.title}>{tabs.find((item) => item.value === tab)?.label}</Text>
          </View>
          <TouchableOpacity style={s.logout} onPress={handleLogout} disabled={loggingOut}>
            {loggingOut
              ? <ActivityIndicator color={C.dangerText} />
              : <Text style={s.logoutText}>Se déconnecter</Text>}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={s.passwordButton}
          onPress={() => setPasswordModalVisible(true)}
          accessibilityRole="button"
        >
          <Text style={s.passwordButtonText}>Changer le mot de passe</Text>
        </TouchableOpacity>

        <View style={s.tabBar}>
          {tabs.map((item) => (
            <TouchableOpacity
              key={item.value}
              style={[s.tab, tab === item.value && s.tabActive]}
              onPress={() => {
                setQuery('');
                setError(null);
                setLoading(true);
                setTab(item.value);
              }}
            >
              <Text style={[s.tabText, tab === item.value && s.tabTextActive]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator style={s.loader} size="large" color={C.teal} />
        ) : error ? (
          <View style={s.state}>
            <Text style={s.error}>{error}</Text>
            <TouchableOpacity style={s.retry} onPress={() => { void refresh(); }}>
              <Text style={s.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {tab === 'dashboard' && dashboard && (
              <>
                <View style={s.grid}>
                  <Stat label="Utilisateurs" value={dashboard.userCount} />
                  <Stat label="Annonces actives" value={dashboard.activeCount} />
                  <Stat label="À valider" value={dashboard.pendingCount} color={C.orange} />
                  <Stat label="Refusées" value={dashboard.rejectedCount} color={C.dangerText} />
                </View>
                <Text style={s.section}>Annonces à valider</Text>
                {dashboard.pendingProperties.length === 0 ? (
                  <Text style={s.empty}>Aucune annonce en attente</Text>
                ) : (
                  dashboard.pendingProperties.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      busy={busyListingId === listing.id}
                      onDetails={() => setSelectedListing(listing)}
                      onApprove={() => { void updateListing(listing, 'approved'); }}
                      onReject={() => confirmRefuse(listing)}
                    />
                  ))
                )}
              </>
            )}

            {tab === 'listings' && (
              <>
                <TextInput
                  style={s.search}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Rechercher une annonce ou un vendeur"
                  placeholderTextColor={C.muted}
                />
                <ScrollView
                  horizontal
                  style={s.filterScroll}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={s.filters}
                >
                  {([
                    ['all', 'Toutes'],
                    ['pending', 'En attente'],
                    ['approved', 'Actives'],
                    ['rejected', 'Refusées'],
                  ] as const).map(([value, label]) => (
                    <TouchableOpacity
                      key={value}
                      style={[s.filter, listingFilter === value && s.filterActive]}
                      onPress={() => setListingFilter(value)}
                    >
                      <Text style={[s.filterText, listingFilter === value && s.filterTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <Text style={s.resultCount}>{filteredListings.length} annonce(s)</Text>
                {filteredListings.length === 0 ? (
                  <Text style={s.empty}>Aucune annonce pour ces critères</Text>
                ) : (
                  filteredListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      busy={busyListingId === listing.id}
                      onDetails={() => setSelectedListing(listing)}
                      onApprove={() => { void updateListing(listing, 'approved'); }}
                      onReject={() => confirmRefuse(listing)}
                    />
                  ))
                )}
              </>
            )}

            {tab === 'users' && (
              <>
                <TextInput
                  style={s.search}
                  value={query}
                  onChangeText={setQuery}
                  placeholder="Rechercher par nom ou email"
                  placeholderTextColor={C.muted}
                />
                <Text style={s.resultCount}>{filteredUsers.length} utilisateur(s)</Text>
                {filteredUsers.length === 0 ? (
                  <Text style={s.empty}>Aucun utilisateur trouvé</Text>
                ) : (
                  filteredUsers.map((user) => (
                    <View key={user.id} style={s.userCard}>
                      <View style={s.userTop}>
                        <View style={s.avatar}>
                          <Text style={s.avatarText}>{user.name.trim().slice(0, 1).toUpperCase() || '?'}</Text>
                        </View>
                        <View style={s.userInfo}>
                          <Text style={s.userName} numberOfLines={1}>{user.name}</Text>
                          <Text style={s.userEmail} numberOfLines={1}>{user.email}</Text>
                          <Text style={s.userMeta}>
                            {user.role === 'admin' ? 'Administrateur' : user.role === 'agent' ? 'Agent' : 'Utilisateur'}
                            {' · '}
                            {user.isBlocked ? 'Bloqué' : 'Actif'}
                          </Text>
                        </View>
                      </View>
                      <View style={s.userActions}>
                        <TouchableOpacity style={s.detailsButton} onPress={() => { void showUserDetails(user); }}>
                          <Text style={s.detailsText}>Voir le profil</Text>
                        </TouchableOpacity>
                        {user.role !== 'admin' && (
                          <TouchableOpacity
                            style={[s.blockButton, user.isBlocked && s.unblockButton]}
                            disabled={busyUserId === user.id}
                            onPress={() => confirmToggleUserBlock(user)}
                          >
                            {busyUserId === user.id
                              ? <ActivityIndicator color={C.dangerText} />
                              : <Text style={s.blockText}>{user.isBlocked ? 'Débloquer' : 'Bloquer'}</Text>}
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  ))
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  content: { padding: 16, paddingBottom: 40, flexGrow: 1 },
  headRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  kicker: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.muted },
  title: { fontFamily: 'Poppins_700Bold', fontSize: 26, color: C.text },
  passwordButton: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center', marginTop: 14 },
  passwordButtonText: { color: C.teal, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  passwordOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 20 },
  passwordModalScroll: { flexGrow: 1, justifyContent: 'center' },
  passwordModal: { width: '100%', maxWidth: 440, alignSelf: 'center', backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.border, padding: 20 },
  passwordModalTitle: { color: C.text, fontFamily: 'Poppins_600SemiBold', fontSize: 20 },
  passwordModalDescription: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 6, marginBottom: 18 },
  passwordLabel: { color: C.text, fontFamily: 'Inter_600SemiBold', fontSize: 12, marginBottom: 6, marginTop: 12 },
  passwordInput: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: C.border, backgroundColor: C.surfaceAlt, paddingHorizontal: 12, color: C.text, fontFamily: 'Inter_400Regular' },
  passwordActions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  passwordCancel: { flex: 1, minHeight: 46, borderRadius: 12, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  passwordCancelText: { color: C.text, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  passwordSubmit: { flex: 1, minHeight: 46, borderRadius: 12, backgroundColor: C.teal, alignItems: 'center', justifyContent: 'center' },
  passwordSubmitText: { color: C.bg, fontFamily: 'Inter_600SemiBold', fontSize: 13 },
  logout: { minHeight: 44, paddingHorizontal: 12, borderRadius: 14, backgroundColor: C.surface, borderWidth: 1, borderColor: C.dangerText, alignItems: 'center', justifyContent: 'center' },
  logoutText: { color: C.dangerText, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  tabBar: { flexDirection: 'row', backgroundColor: C.surface, borderRadius: 14, padding: 4, marginTop: 18 },
  tab: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: C.teal },
  tabText: { color: C.muted, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  tabTextActive: { color: C.bg },
  loader: { marginTop: 56 },
  state: { alignItems: 'center', marginTop: 36 },
  error: { color: C.dangerText, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  retry: { marginTop: 12, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12, backgroundColor: C.surface },
  retryText: { color: C.teal, fontFamily: 'Inter_600SemiBold' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 20 },
  stat: { width: '47%', backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 16 },
  statLabel: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.muted },
  statValue: { fontFamily: 'Poppins_700Bold', fontSize: 30, marginTop: 4 },
  section: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, color: C.text, marginTop: 26, marginBottom: 12 },
  empty: { fontFamily: 'Inter_400Regular', color: C.muted, paddingVertical: 24, textAlign: 'center' },
  search: { height: 48, borderRadius: 14, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface, paddingHorizontal: 14, color: C.text, fontFamily: 'Inter_400Regular', marginTop: 16 },
  filterScroll: { height: 56, flexGrow: 0 },
  filters: { gap: 8, paddingVertical: 8, alignItems: 'center' },
  filter: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  filterActive: { backgroundColor: C.teal, borderColor: C.teal },
  filterText: { color: C.muted, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  filterTextActive: { color: C.bg },
  resultCount: { fontFamily: 'Inter_400Regular', color: C.muted, fontSize: 12, marginBottom: 10 },
  card: { backgroundColor: C.surface, borderRadius: 18, borderWidth: 1, borderColor: C.border, padding: 12, marginBottom: 12 },
  itemTop: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  thumb: { width: 64, height: 64, borderRadius: 12, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  thumbIcon: { color: '#fff', fontSize: 28 },
  itemInfo: { flex: 1 },
  itemTitle: { fontFamily: 'Poppins_600SemiBold', fontSize: 15, color: C.text },
  itemMeta: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.muted, marginTop: 2 },
  itemPrice: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: C.orange, marginTop: 4 },
  listingDetailsButton: { alignSelf: 'flex-start', minHeight: 34, justifyContent: 'center', paddingHorizontal: 10, marginTop: 8, borderRadius: 9, borderWidth: 1, borderColor: C.border },
  listingDetailsText: { color: C.teal, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  listingDetailsOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: 16 },
  listingDetailsModal: { width: '100%', maxWidth: 520, maxHeight: '90%', alignSelf: 'center', backgroundColor: C.surface, borderRadius: 20, borderWidth: 1, borderColor: C.border },
  listingDetailsContent: { padding: 18 },
  listingDetailsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  listingDetailsTitle: { color: C.text, fontFamily: 'Poppins_600SemiBold', fontSize: 18 },
  listingDetailsClose: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  listingDetailsCloseText: { color: C.text, fontSize: 24, lineHeight: 26 },
  listingHero: { height: 190, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  listingDetailsName: { color: C.text, fontFamily: 'Poppins_600SemiBold', fontSize: 18, marginTop: 14 },
  listingDetailsPrice: { color: C.orange, fontFamily: 'Poppins_700Bold', fontSize: 17, marginTop: 4 },
  listingDetailsRows: { marginTop: 12, borderTopWidth: 1, borderTopColor: C.border },
  listingDetailsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: C.border },
  listingDetailsLabel: { flex: 1, color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 12 },
  listingDetailsValue: { flex: 1, color: C.text, textAlign: 'right', fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  listingDetailsSection: { color: C.text, fontFamily: 'Poppins_600SemiBold', fontSize: 15, marginTop: 16 },
  listingDetailsDescription: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 6 },
  listingFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 8 },
  status: { overflow: 'hidden', borderRadius: 8, paddingVertical: 5, paddingHorizontal: 9, fontFamily: 'Inter_600SemiBold', fontSize: 11 },
  actions: { flex: 1, flexDirection: 'row', gap: 8 },
  approve: { flex: 1, minHeight: 42, borderRadius: 11, backgroundColor: C.teal, alignItems: 'center', justifyContent: 'center' },
  approveText: { fontFamily: 'Poppins_600SemiBold', color: C.bg, fontSize: 12 },
  refuse: { flex: 1, minHeight: 42, borderRadius: 11, borderWidth: 1, borderColor: C.dangerText, alignItems: 'center', justifyContent: 'center' },
  refuseText: { fontFamily: 'Poppins_600SemiBold', color: C.dangerText, fontSize: 12 },
  userCard: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 12, marginBottom: 10 },
  userTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: C.blue },
  avatarText: { color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  userInfo: { flex: 1 },
  userName: { color: C.text, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  userEmail: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 2 },
  userMeta: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 4 },
  userActions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  detailsButton: { flex: 1, minHeight: 38, borderRadius: 10, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  detailsText: { color: C.text, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  blockButton: { flex: 1, minHeight: 38, borderRadius: 10, borderWidth: 1, borderColor: C.dangerText, alignItems: 'center', justifyContent: 'center' },
  unblockButton: { borderColor: C.teal },
  blockText: { color: C.dangerText, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
});
