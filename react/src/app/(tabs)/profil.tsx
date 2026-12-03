import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { type ReactNode, useCallback, useState } from 'react';
import { Image, ScrollView, StyleSheet, Switch, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getProfile, initials, setProfile } from '../../profile';
import {
  getProfile as getAuthenticatedProfile,
  getConversations,
  getFavoriteListings,
  getMyListings,
} from '../../api';
import { ThemeColors, useTheme, useThemeStyles } from '../../theme-context';
import { I18nAlert as Alert, I18nText as Text, useLanguage } from '../../i18n';


type RowProps = {
  icon: string;
  label: string;
  right?: ReactNode;
  onPress?: () => void;
  last?: boolean;
};

function Row({ icon, label, right, onPress, last }: RowProps) {
  const s = useThemeStyles(createStyles);
  return (
    <TouchableOpacity activeOpacity={onPress ? 0.7 : 1} onPress={onPress} style={[s.row, !last && s.rowLine]}>
      <Text style={s.rowIcon}>{icon}</Text>
      <Text style={s.rowLabel}>{label}</Text>
      {right}
    </TouchableOpacity>
  );
}

export default function Profil() {
  const router = useRouter();
  const { colors: C, dark, ready, setDarkMode } = useTheme();
  const { language, setLanguage, t } = useLanguage();
  const s = useThemeStyles(createStyles);
  const [profile, setLocal] = useState(getProfile());
  const [stats, setStats] = useState<{ listings: number; favorites: number; messages: number } | null>(null);

  useFocusEffect(
    useCallback(() => {
      setLocal(getProfile());
      let active = true;
      getAuthenticatedProfile()
        .then((authenticatedProfile) => {
          if (active) {
            setLocal(authenticatedProfile);
            setProfile(authenticatedProfile);
          }
        })
        .catch((error) => {
          if (active) {
            Alert.alert('Profil indisponible', error instanceof Error ? error.message : 'Une erreur est survenue.');
          }
        });

      Promise.all([getMyListings(), getFavoriteListings(), getConversations()])
        .then(([listings, favorites, conversations]) => {
          if (active) {
            setStats({
              listings: listings.length,
              favorites: favorites.length,
              messages: conversations.length,
            });
          }
        })
        .catch((error) => {
          if (active) {
            Alert.alert('Statistiques indisponibles', error instanceof Error ? error.message : 'Une erreur est survenue.');
          }
        });
      return () => {
        active = false;
      };
    }, [])
  );

  const selectLanguage = () => {
    Alert.alert(t('Langue'), undefined, [
      { text: 'Français (FR)', onPress: () => { void changeLanguage('fr'); } },
      { text: 'English (EN)', onPress: () => { void changeLanguage('en'); } },
      { text: 'العربية (AR)', onPress: () => { void changeLanguage('ar'); } },
      { text: t('Annuler'), style: 'cancel' },
    ]);
  };

  const changeLanguage = async (next: 'fr' | 'en' | 'ar') => {
    try {
      await setLanguage(next);
    } catch (error) {
      Alert.alert(
        'Langue non enregistrée',
        error instanceof Error ? error.message : 'Une erreur est survenue.',
      );
    }
  };

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={s.heading}>Profil</Text>

        {/* Carte utilisateur */}
        <View style={s.userCard}>
          <LinearGradient colors={[C.blue, '#14B8A6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.avatar}>
            {profile.avatar
              ? <Image source={{ uri: profile.avatar }} style={[StyleSheet.absoluteFill, { borderRadius: 34 }]} resizeMode="cover" />
              : <Text style={s.avatarText}>{initials(profile.name) || '?'}</Text>}
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={s.name}>{profile.name}</Text>
            <Text style={s.email}>{profile.email}</Text>
            <TouchableOpacity onPress={() => router.push('/modifier-profil' as never)}>
              <Text style={s.edit}>Modifier le profil</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Compteurs */}
        <View style={s.stats}>
          {[
            [stats ? String(stats.listings) : '—', 'Annonces', '/mes-annonces'],
            [stats ? String(stats.favorites) : '—', 'Favoris', '/favoris'],
            [stats ? String(stats.messages) : '—', 'Messages', '/messages'],
          ].map(([n, l, route]) => (
            <TouchableOpacity key={l} style={s.stat} onPress={() => router.push(route as never)}>
              <Text style={s.statNum}>{n}</Text>
              <Text style={s.statLabel}>{l}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Réglages */}
        <View style={s.list}>
          <Row icon="⌂" label="Mes annonces" right={<Text style={s.chev}>›</Text>} onPress={() => router.push('/mes-annonces' as never)} />
          <Row icon="♡" label="Mes favoris" right={<Text style={s.chev}>›</Text>} onPress={() => router.push('/favoris' as never)} />
          <Row icon="✉" label="Mes messages" right={<Text style={s.chev}>›</Text>} onPress={() => router.push('/messages' as never)} />
          <Row
            icon="🔔"
            label={t('Notifications')}
            right={<Text style={s.chev}>›</Text>}
            onPress={() => router.push('/notifications' as never)}
          />
          <Row
            icon="🌐"
            label={t('Langue')}
            right={<Text style={s.value}>{language === 'fr' ? 'Français' : language === 'en' ? 'English' : 'العربية'}</Text>}
            onPress={selectLanguage}
          />
          <Row
            icon="☾"
            label="Mode sombre"
            right={
              <Switch
                value={dark}
                onValueChange={(value) => {
                  void setDarkMode(value).catch((error) => {
                    Alert.alert('Thème non enregistré', error instanceof Error ? error.message : 'Une erreur est survenue.');
                  });
                }}
                disabled={!ready}
                trackColor={{ false: C.border, true: C.teal }}
                thumbColor="#fff"
              />
            }
            last
          />
        </View>

        {/* Déconnexion */}
        <TouchableOpacity style={s.logout} onPress={() => router.replace('/login' as never)}>
          <Text style={s.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  heading: { fontFamily: 'Poppins_700Bold', fontSize: 26, color: C.text, marginBottom: 16, marginTop: 8 },
  userCard: {
    flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: C.surface,
    borderRadius: 22, padding: 18,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2,
  },
  avatar: { width: 68, height: 68, borderRadius: 34, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatarText: { fontFamily: 'Poppins_700Bold', fontSize: 22, color: '#fff' },
  name: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, color: C.text },
  email: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.muted, marginTop: 2 },
  edit: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: C.blue, marginTop: 6 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 14 },
  stat: { flex: 1, backgroundColor: C.surface, borderRadius: 18, paddingVertical: 16, alignItems: 'center' },
  statNum: { fontFamily: 'Poppins_700Bold', fontSize: 20, color: C.blue },
  statLabel: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.muted, marginTop: 2 },
  list: { backgroundColor: C.surface, borderRadius: 22, marginTop: 14, paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, height: 56 },
  rowLine: { borderBottomWidth: 1, borderBottomColor: C.border },
  rowIcon: { fontSize: 20, color: C.blue, width: 26, textAlign: 'center' },
  rowLabel: { flex: 1, fontFamily: 'Inter_400Regular', fontSize: 16, color: C.text },
  chev: { fontSize: 24, color: C.muted },
  value: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.muted },
  logout: {
    height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: '#FCA5A5',
    alignItems: 'center', justifyContent: 'center', marginTop: 18, backgroundColor: C.surface,
  },
  logoutText: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.dangerText },
});


