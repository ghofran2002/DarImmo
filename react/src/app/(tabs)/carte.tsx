import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { getListings } from '../../api';
import type { Listing } from '../../data';
import RealMap from '../../components/RealMap';
import { ListingImage } from '../../components/ListingCard';
import type { MapCoordinate, MapListingMarker } from '../../components/real-map.types';
import { applyFilters, getFilters, setFilters } from '../../filters';
import { ThemeColors, useTheme, useThemeStyles } from '../../theme-context';
import { formatListingPrice, I18nAlert as Alert, I18nText as Text, I18nTextInput, useLanguage } from '../../i18n';
import { backOrNavigate } from '../../navigation';

const short = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)} K` : `${n} DT`);
const TUNIS_CENTER: MapCoordinate = { latitude: 36.8065, longitude: 10.1815 };

export default function Carte() {
  const { colors: C } = useTheme();
  const { language } = useLanguage();
  const s = useThemeStyles(createStyles);
  const router = useRouter();
  const [list, setList] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState(() => getFilters().query);
  const [selectedId, setSelectedId] = useState(list[0]?.id);
  const selected = list.find((l) => l.id === selectedId) ?? list[0];
  const mapListings = useMemo<MapListingMarker[]>(
    () =>
      list.flatMap((listing) =>
        listing.lat !== null && listing.lng !== null
          ? [{
              id: listing.id,
              title: listing.title,
              price: short(listing.priceNum),
              latitude: listing.lat,
              longitude: listing.lng,
            }]
          : [],
      ),
    [list],
  );
  const initialCenter = useMemo(
    () => mapListings[0]
      ? { latitude: mapListings[0].latitude, longitude: mapListings[0].longitude }
      : TUNIS_CENTER,
    [mapListings],
  );
  const searchListings = useCallback(async () => {
    const filters = { ...getFilters(), query: query.trim() };
    setFilters(filters);
    setSearching(true);
    try {
      const listings = await getListings(filters, 100);
      const filtered = applyFilters(listings, filters);
      setList(filtered);
      setSelectedId(filtered[0]?.id);
    } catch (error) {
      Alert.alert('Carte indisponible', error instanceof Error ? error.message : 'Impossible de charger les annonces.');
    } finally {
      setSearching(false);
    }
  }, [query]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      setQuery(getFilters().query);
      getListings(undefined, 100)
        .then((listings) => {
          if (active) {
            const filtered = applyFilters(listings, getFilters());
            setList(filtered);
            setSelectedId(filtered[0]?.id);
          }
        })
        .catch((error) => {
          if (active) {
            Alert.alert('Carte indisponible', error instanceof Error ? error.message : 'Impossible de charger les annonces.');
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
    <View style={s.screen}>
      <RealMap
        style={s.map}
        listings={mapListings}
        initialCenter={initialCenter}
        onSelectListing={setSelectedId}
      />

      {/* Barre du haut */}
      <SafeAreaView edges={['top']} style={s.top} pointerEvents="box-none">
        <View style={s.topRow}>
          <TouchableOpacity style={s.round} onPress={() => backOrNavigate(router, () => router.replace('/(tabs)/home' as never))}>
            <Text style={s.roundText}>‹</Text>
          </TouchableOpacity>
          <View style={s.search}>
            <Ionicons name="search-outline" size={19} color={C.muted} />
            <I18nTextInput
              style={s.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Ville, quartier, adresse"
              placeholderTextColor={C.muted}
              editable={!searching}
              returnKeyType="search"
              onSubmitEditing={() => void searchListings()}
              accessibilityLabel="Rechercher une annonce par ville ou quartier"
            />
            {!!query && (
              <TouchableOpacity
                onPress={() => setQuery('')}
                hitSlop={8}
                accessibilityLabel="Effacer la recherche"
              >
                <Text style={s.clear}>×</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        <TouchableOpacity style={s.zone} onPress={() => void searchListings()} disabled={searching}>
          {searching
            ? <ActivityIndicator size="small" color="#fff" />
            : <Text style={s.zoneText}>Rechercher</Text>}
        </TouchableOpacity>
      </SafeAreaView>

      {/* Aperçu */}
      {loading ? (
        <View style={s.preview}>
          <ActivityIndicator color={C.blue} />
        </View>
      ) : selected ? (
        <TouchableOpacity
          activeOpacity={0.9}
          style={s.preview}
          onPress={() => router.push(`/bien/${selected.id}` as never)}
        >
          <View style={[s.thumb, { backgroundColor: selected.colors[0] }]}>
            <ListingImage
              uri={selected.images?.[0]}
              style={StyleSheet.absoluteFill}
              fallback={<Text style={{ fontSize: 36, color: 'rgba(255,255,255,0.6)' }}>⌂</Text>}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.price}>{formatListingPrice(selected.priceNum, selected.mode, language)}</Text>
            <Text style={s.title} numberOfLines={1}>{selected.title}</Text>
            <Text style={s.meta} numberOfLines={1}>
              {[
                selected.place,
                selected.ch > 0 && (language === 'fr' ? `${selected.ch} ch` : language === 'en' ? `${selected.ch} bed` : `${selected.ch} غرفة`),
                selected.m2 > 0 && `${selected.m2} m²`,
              ].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </TouchableOpacity>
      ) : (
        <View style={s.preview}>
          <Text style={s.meta}>Aucun bien dans cette zone</Text>
        </View>
      )}
    </View>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.surfaceAlt },
  map: { flex: 1, backgroundColor: C.surfaceAlt, overflow: 'hidden' },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 16 },
  topRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  round: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center' },
  roundText: { fontSize: 28, color: C.text, marginTop: -4 },
  search: { flex: 1, height: 48, borderRadius: 14, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14 },
  searchInput: { flex: 1, height: 48, fontFamily: 'Inter_400Regular', fontSize: 15, color: C.text, padding: 0 },
  clear: { fontSize: 20, color: C.muted, paddingHorizontal: 2 },
  zone: { alignSelf: 'center', marginTop: 12, backgroundColor: C.blue, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20 },
  zoneText: { fontFamily: 'Inter_600SemiBold', color: '#fff', fontSize: 13 },
  preview: {
    position: 'absolute', left: 16, right: 16, bottom: 16, backgroundColor: C.surface, borderRadius: 18,
    padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 5,
  },
  thumb: { width: 84, height: 84, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  price: { fontFamily: 'Poppins_700Bold', fontSize: 17, color: C.orange },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.text, marginTop: 2 },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.muted, marginTop: 4 },
});