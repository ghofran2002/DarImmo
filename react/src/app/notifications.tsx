import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
  Switch,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import { AndroidImportance } from 'expo-notifications';
import * as ExpoNotifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import {
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  registerDeviceToken,
  unregisterDeviceToken,
} from '../api';
import type { AppNotification } from '../api';
import { ThemeColors, useTheme, useThemeStyles } from '../theme-context';
import { I18nAlert as Alert, I18nText as Text, useLanguage } from '../i18n';
import { backOrNavigate } from '../navigation';

const pushTokenKey = 'darimmo.push-token';

export default function NotificationsScreen() {
  const { colors: C } = useTheme();
  const { language, t } = useLanguage();
  const s = useThemeStyles(createStyles);
  const router = useRouter();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushReady, setPushReady] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const loadPushState = async () => {
      try {
        if (Platform.OS === 'web') return;
        const [permission, token] = await Promise.all([
          ExpoNotifications.getPermissionsAsync(),
          SecureStore.getItemAsync(pushTokenKey),
        ]);
        if (active) setPushEnabled(permission.granted && Boolean(token));
      } catch (loadError) {
        if (active) {
          Alert.alert(
            'Notifications indisponibles',
            loadError instanceof Error ? loadError.message : 'Impossible de vérifier les notifications.',
          );
        }
      } finally {
        if (active) setPushReady(true);
      }
    };
    void loadPushState();
    return () => {
      active = false;
    };
  }, []);

  const updatePushNotifications = async (enabled: boolean) => {
    if (pushBusy) return;
    setPushBusy(true);
    try {
      if (Platform.OS === 'web') {
        throw new Error('Les notifications push nécessitent l’application mobile.');
      }
      if (!enabled) {
        const token = await SecureStore.getItemAsync(pushTokenKey);
        if (token) await unregisterDeviceToken(token);
        await SecureStore.deleteItemAsync(pushTokenKey);
        setPushEnabled(false);
        return;
      }

      if (Platform.OS === 'android') {
        await ExpoNotifications.setNotificationChannelAsync('default', {
          name: 'Notifications DarImmo',
          importance: AndroidImportance.MAX,
        });
      }
      let permission = await ExpoNotifications.getPermissionsAsync();
      if (!permission.granted) permission = await ExpoNotifications.requestPermissionsAsync();
      if (!permission.granted) {
        throw new Error('Autorisez les notifications dans les réglages de votre appareil.');
      }

      const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
      if (!projectId) throw new Error('Identifiant du projet Expo introuvable.');
      const { data: token } = await ExpoNotifications.getExpoPushTokenAsync({ projectId });
      await registerDeviceToken(token, Platform.OS);
      await SecureStore.setItemAsync(pushTokenKey, token);
      setPushEnabled(true);
    } catch (pushError) {
      Alert.alert(
        'Notifications non activées',
        pushError instanceof Error ? pushError.message : 'Une erreur est survenue.',
      );
    } finally {
      setPushBusy(false);
    }
  };

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const feed = await getNotifications();
      setNotifications(feed.notifications);
      setUnreadCount(feed.unreadCount);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Impossible de charger les notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadNotifications();
    }, [loadNotifications])
  );

  const openNotification = async (notification: AppNotification) => {
    if (!notification.read) {
      try {
        await markNotificationRead(notification.id);
        setNotifications((current) =>
          current.map((item) => item.id === notification.id ? { ...item, read: true } : item)
        );
        setUnreadCount((current) => Math.max(0, current - 1));
      } catch (readError) {
        Alert.alert('Notification non mise à jour', readError instanceof Error ? readError.message : 'Une erreur est survenue.');
        return;
      }
    }

    if (notification.type === 'message' && notification.data.senderId) {
      router.push({ pathname: '/chat/[id]', params: { id: notification.data.senderId } } as never);
    } else if (
      (notification.type === 'property_approved' || notification.type === 'property_rejected') &&
      notification.data.propertyId
    ) {
      router.push(`/bien/${notification.data.propertyId}` as never);
    }
  };

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
    } catch (markError) {
      Alert.alert('Action impossible', markError instanceof Error ? markError.message : 'Une erreur est survenue.');
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <View style={s.header}>
        <TouchableOpacity style={s.back} onPress={() => backOrNavigate(router, () => router.replace('/(tabs)/profil' as never))}>
          <Text style={s.backText}>‹</Text>
        </TouchableOpacity>
        <View style={s.headerTitle}>
          <Text style={s.title}>Notifications</Text>
          <Text style={s.subtitle}>{t('Notifications non lues')}: {unreadCount}</Text>
        </View>
        <TouchableOpacity
          style={s.markAll}
          onPress={() => { void markAllRead(); }}
          disabled={markingAll || unreadCount === 0}
        >
          {markingAll
            ? <ActivityIndicator color={C.teal} />
            : <Text style={[s.markAllText, unreadCount === 0 && s.disabledText]}>Tout lire</Text>}
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={s.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => { void loadNotifications(); }} tintColor={C.teal} />}
      >
        <View style={s.pushSettings}>
          <View style={{ flex: 1 }}>
            <Text style={s.pushTitle}>Notifications push</Text>
            <Text style={s.pushDescription}>Recevoir les notifications push</Text>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={(enabled) => { void updatePushNotifications(enabled); }}
            disabled={!pushReady || pushBusy}
            trackColor={{ false: C.border, true: C.teal }}
            thumbColor="#fff"
          />
        </View>
        {loading && notifications.length === 0 ? (
          <ActivityIndicator style={s.loader} size="large" color={C.teal} />
        ) : error ? (
          <View style={s.empty}>
            <Text style={s.error}>{error}</Text>
            <TouchableOpacity style={s.retry} onPress={() => { void loadNotifications(); }}>
              <Text style={s.retryText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        ) : notifications.length === 0 ? (
          <Text style={s.emptyText}>Vous n’avez aucune notification pour le moment.</Text>
        ) : (
          notifications.map((notification) => {
            const createdAt = new Date(notification.createdAt);
            const locale = language === 'fr' ? 'fr-FR' : language === 'en' ? 'en-US' : 'ar-TN';
            const date = Number.isNaN(createdAt.getTime()) ? '' : createdAt.toLocaleString(locale);
            return (
              <TouchableOpacity
                key={notification.id}
                style={[s.card, !notification.read && s.unreadCard]}
                onPress={() => { void openNotification(notification); }}
              >
                <View style={s.cardTop}>
                  <Text style={s.cardTitle}>{notification.title}</Text>
                  {!notification.read && <View style={s.unreadDot} />}
                </View>
                <Text style={s.message}>{notification.message}</Text>
                {!!date && <Text style={s.date}>{date}</Text>}
                <Text style={s.readStatus}>{notification.read ? 'Lu' : 'Non lu'}</Text>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderBottomWidth: 1, borderBottomColor: C.border },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  backText: { color: C.text, fontSize: 28, marginTop: -4 },
  headerTitle: { flex: 1 },
  title: { color: C.text, fontFamily: 'Poppins_600SemiBold', fontSize: 20 },
  subtitle: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 12 },
  markAll: { minWidth: 58, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  markAllText: { color: C.teal, fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  disabledText: { color: C.muted },
  list: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  loader: { marginTop: 48 },
  empty: { alignItems: 'center', paddingVertical: 36 },
  emptyText: { color: C.muted, fontFamily: 'Inter_400Regular', textAlign: 'center', marginTop: 48 },
  error: { color: C.dangerText, fontFamily: 'Inter_400Regular', textAlign: 'center' },
  retry: { marginTop: 12, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 12, backgroundColor: C.surface },
  retryText: { color: C.teal, fontFamily: 'Inter_600SemiBold' },
  card: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 10 },
  unreadCard: { borderColor: C.teal },
  cardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  cardTitle: { flex: 1, color: C.text, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.teal },
  message: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 13, lineHeight: 19, marginTop: 6 },
  date: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 11, marginTop: 8 },
  readStatus: { color: C.teal, fontFamily: 'Inter_600SemiBold', fontSize: 11, marginTop: 8 },
  pushSettings: { backgroundColor: C.surface, borderRadius: 16, borderWidth: 1, borderColor: C.border, padding: 14, marginBottom: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  pushTitle: { color: C.text, fontFamily: 'Inter_600SemiBold', fontSize: 14 },
  pushDescription: { color: C.muted, fontFamily: 'Inter_400Regular', fontSize: 12, marginTop: 3 },
});
