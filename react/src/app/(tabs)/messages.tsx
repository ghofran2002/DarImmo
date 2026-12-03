import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConversationPreview, getConversations } from '../../api';
import { ThemeColors, useThemeStyles } from '../../theme-context';
import { I18nAlert as Alert, I18nText as Text } from '../../i18n';

export default function Messages() {
  const router = useRouter();
  const s = useThemeStyles(createStyles);
  const [convs, setConvs] = useState<ConversationPreview[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      getConversations()
        .then((items) => {
          if (active) setConvs(items);
        })
        .catch((error) => {
          if (active) {
            Alert.alert('Messages indisponibles', error instanceof Error ? error.message : 'Une erreur est survenue.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      <Text style={s.heading}>Messages</Text>
      <FlatList
        data={convs}
        keyExtractor={(c) => c.userId}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListEmptyComponent={<Text style={s.empty}>{loading ? 'Chargement...' : 'Aucune conversation'}</Text>}
        renderItem={({ item }) => {
          return (
            <TouchableOpacity
              style={s.row}
              onPress={() => router.push({
                pathname: '/chat/[id]',
                params: { id: item.userId, name: item.name },
              } as never)}
            >
              <View style={s.avatar}>
                <Text style={s.avatarText}>{item.initials}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.name}>{item.name}</Text>
                <Text style={s.last} numberOfLines={1}>{item.lastMessage}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  heading: { fontFamily: 'Poppins_700Bold', fontSize: 26, color: C.text, paddingHorizontal: 16, marginTop: 8 },
  empty: { textAlign: 'center', fontFamily: 'Inter_400Regular', color: C.muted, paddingVertical: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.surface, borderRadius: 18, padding: 14 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Poppins_600SemiBold', color: '#fff' },
  name: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.text },
  last: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.muted, marginTop: 3 },
});