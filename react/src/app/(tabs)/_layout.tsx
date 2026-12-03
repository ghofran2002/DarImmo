import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { TouchableOpacity, View, ColorValue, Text } from 'react-native';
import { useTheme } from '../../theme-context';
import { useLanguage } from '../../i18n';
import { useUnreadMessages } from '../../unread-messages-context';

type IconName = keyof typeof Ionicons.glyphMap;

const icon = (on: IconName, off: IconName, muted: string) =>
  function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    const iconColor = color == null || typeof color === 'number' ? muted : color;
    return <Ionicons name={focused ? on : off} size={size} color={iconColor} />;
  };

function PlusButton({ onPress }: any) {
  const { colors: C } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center' }}>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.9}
        style={{
          top: -18, width: 56, height: 56, borderRadius: 28, backgroundColor: C.blue,
          alignItems: 'center', justifyContent: 'center',
          shadowColor: C.blue, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 8,
        }}
      >
        <Ionicons name="add" size={32} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

export default function TabsLayout() {
  const { colors: C } = useTheme();
  const { t } = useLanguage();
  const { unreadCount } = useUnreadMessages();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.blue,
        tabBarInactiveTintColor: C.muted,
        tabBarLabelStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 11 },
        tabBarStyle: { height: 64, paddingTop: 6, paddingBottom: 8, backgroundColor: C.surface, borderTopColor: C.border },
      }}
    >
      <Tabs.Screen name="home" options={{ title: t('Accueil'), tabBarIcon: icon('home', 'home-outline', C.muted) }} />
      <Tabs.Screen name="carte" options={{ title: t('Carte'), tabBarIcon: icon('location', 'location-outline', C.muted) }} />
      <Tabs.Screen name="publier" options={{ title: '', tabBarButton: (props) => <PlusButton {...props} /> }} />
      <Tabs.Screen
        name="messages"
        options={{
          title: t('Messages'),
          tabBarIcon: ({ color, size, focused }) => (
            <View>
              <Ionicons
                name={focused ? 'chatbubble' : 'chatbubble-outline'}
                size={size}
                color={typeof color === 'string' ? color : C.muted}
              />
              {unreadCount > 0 && (
                <View style={{
                  position: 'absolute', right: -9, top: -5, minWidth: 16, height: 16,
                  borderRadius: 8, backgroundColor: '#EF4444', alignItems: 'center', justifyContent: 'center',
                  paddingHorizontal: 3,
                }}>
                  <Text style={{ color: '#fff', fontSize: 9, lineHeight: 12, fontWeight: '700' }}>
                    {unreadCount}
                  </Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen name="profil" options={{ title: t('Profil'), tabBarIcon: icon('person', 'person-outline', C.muted) }} />
    </Tabs>
  );
}
