import { View, TouchableOpacity, StyleSheet, ScrollView, Linking, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Listing } from '../../data';
import { ListingImage } from '../../components/ListingCard';
import { getListing } from '../../api';
import { toggleFav } from '../../favorites';
import { useFavs } from '../../useFavs';
import { ThemeColors, useTheme, useThemeStyles } from '../../theme-context';
import { formatListingPrice, I18nAlert as Alert, I18nText as Text, useLanguage } from '../../i18n';
import { backOrNavigate } from '../../navigation';

export default function Detail() {
  const { colors: C } = useTheme();
  const { width: screenWidth } = useWindowDimensions();
  const { language } = useLanguage();
  const s = useThemeStyles(createStyles);
  const router = useRouter();
  const favs = useFavs();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Listing>();
  const [imageIndex, setImageIndex] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      if (id) {
        getListing(id)
          .then((listing) => {
          if (active) {
            setItem(listing);
            setImageIndex(0);
          }
          })
          .catch(() => {
            if (active) setItem(undefined);
          });
      }
      return () => {
        active = false;
      };
    }, [id])
  );

  if (!item) {
    return (
      <SafeAreaView style={s.screen}>
        <Text style={s.notFound}>Bien introuvable</Text>
        <TouchableOpacity onPress={() => backOrNavigate(router, () => router.replace('/(tabs)/home' as never))}>
          <Text style={s.link}>Retour</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const location = item.address && item.address !== item.place
    ? `${item.address}, ${item.place}`
    : item.place;
  const imageUrls = item.images ?? [];

  return (
    <View style={s.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: 110 }}>
        <LinearGradient colors={item.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.photo}>
          {imageUrls.length > 0 ? (
            <ScrollView
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              style={StyleSheet.absoluteFill}
              onMomentumScrollEnd={(event) => {
                setImageIndex(Math.round(event.nativeEvent.contentOffset.x / screenWidth));
              }}
            >
              {imageUrls.map((uri, index) => (
                <View
                  key={`${uri}-${index}`}
                  style={{
                    width: screenWidth,
                    height: 300,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ListingImage
                    uri={uri}
                    style={StyleSheet.absoluteFill}
                    fallback={<Text style={s.houseIcon}>⌂</Text>}
                  />
                </View>
              ))}
            </ScrollView>
          ) : (
            <ListingImage
              style={StyleSheet.absoluteFill}
              fallback={<Text style={s.houseIcon}>⌂</Text>}
            />
          )}
          <TouchableOpacity style={s.round} onPress={() => backOrNavigate(router, () => router.replace('/(tabs)/home' as never))}>
            <Text style={s.roundText}>‹</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.round, { right: 16, left: undefined }]} onPress={() => toggleFav(item.id)}>
            <Text style={{ color: C.orange, fontSize: 20 }}>{favs.includes(item.id) ? '♥' : '♡'}</Text>
          </TouchableOpacity>
          {imageUrls.length > 1 && (
            <View style={s.imageDots}>
              {imageUrls.map((uri, index) => (
                <View
                  key={`${uri}-indicator-${index}`}
                  style={[s.imageDot, index === imageIndex && s.imageDotActive]}
                />
              ))}
            </View>
          )}
        </LinearGradient>

        <View style={s.sheet}>
          <View style={s.priceRow}>
            <Text style={s.price}>{formatListingPrice(item.priceNum, item.mode, language)}</Text>
            <View style={s.badge}>
              <Text style={s.badgeText}>{item.mode === 'acheter' ? 'À vendre' : 'À louer'}</Text>
            </View>
          </View>
          <Text style={s.title}>{item.title}</Text>
          <Text style={s.place}>{location}</Text>

          <View style={s.tiles}>
            {item.ch > 0 && <Tile value={String(item.ch)} label="Chambres" />}
            {item.sdb > 0 && <Tile value={String(item.sdb)} label="Salles de bain" />}
            {item.m2 > 0 && <Tile value={String(item.m2)} label="m²" />}
          </View>

          {!!item.description?.trim() && (
            <>
              <Text style={s.section}>Description</Text>
              <Text style={s.desc}>{item.description}</Text>
            </>
          )}

          <View style={s.seller}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>{item.owner?.name?.trim().split(/\s+/).map((part) => part[0] ?? '').join('').slice(0, 2).toUpperCase() || 'PR'}</Text>
            </View>
            <View>
            <Text style={s.sellerName}>{item.owner?.name || 'Propriétaire'}</Text>
              <Text style={s.sellerRole}>Propriétaire</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={s.bottom}>
        <View style={s.bottomRow}>
          <TouchableOpacity style={s.call} onPress={() => Linking.openURL('tel:+21600000000')}>
            <Text style={s.callText}>Appeler</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={s.contact}
            onPress={() => {
              if (!item.owner?.id) {
                Alert.alert('Contact indisponible', 'Le propriétaire de cette annonce est introuvable.');
                return;
              }
              router.push({
                pathname: '/chat/[id]',
                params: { id: item.owner.id, name: item.owner.name, propertyId: item.id },
              } as never);
            }}
          >
            <Text style={s.contactText}>Contacter</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
}

function Tile({ value, label }: { value: string; label: string }) {
  const s = useThemeStyles(createStyles);
  return (
    <View style={s.tile}>
      <Text style={s.tileValue}>{value}</Text>
      <Text style={s.tileLabel}>{label}</Text>
    </View>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  notFound: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, textAlign: 'center', marginTop: 80, color: C.text },
  link: { fontFamily: 'Inter_600SemiBold', color: C.blue, textAlign: 'center', marginTop: 16 },
  photo: { height: 300, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  imageDots: { position: 'absolute', bottom: 16, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  imageDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.5)' },
  imageDotActive: { backgroundColor: '#fff' },
  houseIcon: { fontSize: 90, color: 'rgba(255,255,255,0.5)' },
  round: {
    position: 'absolute', top: 50, left: 16, width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.surface, alignItems: 'center', justifyContent: 'center',
  },
  roundText: { fontSize: 28, color: C.text, marginTop: -4 },
  sheet: { backgroundColor: C.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, marginTop: -28, padding: 20 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontFamily: 'Poppins_700Bold', fontSize: 26, color: C.orange },
  badge: { backgroundColor: C.successBg, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 12 },
  badgeText: { fontFamily: 'Inter_600SemiBold', fontSize: 12, color: C.teal },
  title: { fontFamily: 'Poppins_600SemiBold', fontSize: 18, color: C.text, marginTop: 8 },
  place: { fontFamily: 'Inter_400Regular', color: C.muted, marginTop: 4 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 18 },
  tile: { flex: 1, backgroundColor: C.surface, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  tileValue: { fontFamily: 'Poppins_700Bold', fontSize: 18, color: C.text },
  tileLabel: { fontFamily: 'Inter_400Regular', fontSize: 11, color: C.muted, marginTop: 2, textAlign: 'center' },
  section: { fontFamily: 'Poppins_600SemiBold', fontSize: 16, color: C.text, marginTop: 22 },
  desc: { fontFamily: 'Inter_400Regular', fontSize: 14, color: C.muted, lineHeight: 21, marginTop: 8 },
  seller: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.surface, borderRadius: 16, padding: 14, marginTop: 20 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: 'Poppins_600SemiBold', color: '#fff' },
  sellerName: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.text },
  sellerRole: { fontFamily: 'Inter_400Regular', fontSize: 13, color: C.muted },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.border },
  bottomRow: { flexDirection: 'row', gap: 12, padding: 16 },
  call: { flex: 1, height: 52, borderRadius: 14, borderWidth: 1.5, borderColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  callText: { fontFamily: 'Poppins_600SemiBold', color: C.blue, fontSize: 15 },
  contact: { flex: 2, height: 52, borderRadius: 14, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  contactText: { fontFamily: 'Poppins_600SemiBold', color: '#fff', fontSize: 15 },
});
