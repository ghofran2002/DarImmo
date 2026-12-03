import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { View } from 'react-native';
import { I18nText as Text, LanguageProvider, useLanguage } from '../i18n';
import { StatusBar } from 'expo-status-bar';
import { useNetInfo } from '@react-native-community/netinfo';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import { Inter_400Regular, Inter_600SemiBold } from '@expo-google-fonts/inter';
import { ThemeProvider, useTheme } from '../theme-context';
import { UnreadMessagesProvider } from '../unread-messages-context';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export default function RootLayout() {
  return (
    <LanguageProvider>
      <ThemeProvider>
        <UnreadMessagesProvider>
          <RootNavigator />
        </UnreadMessagesProvider>
      </ThemeProvider>
    </LanguageProvider>
  );
}

function RootNavigator() {
  const router = useRouter();
  const [loaded, error] = useFonts({
    Poppins_600SemiBold,
    Poppins_700Bold,
    Inter_400Regular,
    Inter_600SemiBold,
  });
  const net = useNetInfo();
  const { colors, dark } = useTheme();
  const { ready: languageReady, isRTL } = useLanguage();

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data ?? {};
      if (data.type === 'message' && typeof data.senderId === 'string') {
        router.push({ pathname: '/chat/[id]', params: { id: data.senderId } } as never);
      } else if (
        (data.type === 'property_approved' || data.type === 'property_rejected') &&
        typeof data.propertyId === 'string'
      ) {
        router.push(`/bien/${data.propertyId}` as never);
      }
    });
    return () => subscription.remove();
  }, [router]);

  if ((!loaded && !error) || !languageReady) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: colors.bg, direction: isRTL ? 'rtl' : 'ltr' }}>
        {net.isConnected === false && (
          <View style={{ backgroundColor: '#B91C1C', paddingTop: 36, paddingBottom: 8, alignItems: 'center' }}>
            <Text style={{ color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 13 }}>
              Pas de connexion internet
            </Text>
          </View>
        )}
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen
            name="filtres"
            options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }}
          />
        </Stack>
      </View>
    </SafeAreaProvider>
  );
}
