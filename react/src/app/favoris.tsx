import { View, TouchableOpacity, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCallback, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { Listing } from '../data';
import { getFavoriteListings } from '../api';
import { useFavs } from '../useFavs';
import { ListingRow } from '../components/ListingCard';
import { ThemeColors, useThemeStyles } from '../theme-context';
import { I18nAlert as Alert, I18nText as Text } from '../i18n';
import { backOrNavigate } from '../navigation';

export default function Favoris() {
  const router = useRouter();
  const s = useThemeStyles(createStyles);
  const favs = useFavs();
  const [list, setList] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      getFavoriteListings()
        .then((listings) => {
          if (active) setList(listings);
        })
        .catch((error) => {
          if (active) {
            Alert.alert('Favoris indisponibles', error instanceof Error ? error.message : 'Une erreur est survenue.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    // Refresh server favorites when the local favorite set changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [favs])
  );

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.top}>
        <TouchableOpacity style={s.back} onPress={() => backOrNavigate(router, () => router.replace('/(tabs)/profil' as never))}>
          <Text style={s.backText}>‹</Text>
        </TouchableOpacity>
        <Text style={s.heading}>Mes favoris</Text>
      </View>
      <FlatList
        data={list}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => <ListingRow item={item} />}
        ListEmptyComponent={<Text style={s.empty}>{loading ? 'Chargement...' : 'Aucun favori pour le moment'}</Text>}
      />
    </SafeAreaView>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  backText: { fontSize: 28, color: C.text, marginTop: -4 },
  heading: { fontFamily: 'Poppins_600SemiBold', fontSize: 20, color: C.text },
  empty: { textAlign: 'center', fontFamily: 'Inter_400Regular', color: C.muted, paddingVertical: 40 },
});
