import { useFavs } from '../useFavs';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import type { ImageStyle, StyleProp } from 'react-native';
import { Listing, normalizeImageUrl } from '../data';
import { toggleFav } from '../favorites';
import { ThemeColors, useTheme, useThemeStyles } from '../theme-context';
import { formatListingPrice, I18nText as Text, useLanguage } from '../i18n';

function Heart({ id, size = 38 }: { id: string; size?: number }) {
  const { colors: C } = useTheme();
  const s = useThemeStyles(createStyles);
  const favs = useFavs();
  const on = favs.includes(id);
  return (
    <TouchableOpacity
      onPress={(event) => {
        event.stopPropagation?.();
        toggleFav(id);
      }}
      hitSlop={8}
      style={[s.heart, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <Text style={{ color: C.orange, fontSize: size * 0.55 }}>{on ? '♥' : '♡'}</Text>
    </TouchableOpacity>
  );
}

export { Heart };

export function ListingImage({
  uri,
  style,
  fallback,
}: {
  uri?: string | null;
  style: StyleProp<ImageStyle>;
  fallback: ReactNode;
}) {
  const imageUri = normalizeImageUrl(uri);
  const [failedUri, setFailedUri] = useState<string | null>(null);
  if (!imageUri || failedUri === imageUri) return <>{fallback}</>;

  return (
    <Image
      source={{ uri: imageUri }}
      style={style}
      resizeMode="cover"
      onError={() => {
        console.warn(`Property image failed to load from ${new URL(imageUri).host}`);
        setFailedUri(imageUri);
      }}
    />
  );
}

// Grande carte (carrousel "Près de vous")
export function ListingCard({ item, width = 270 }: { item: Listing; width?: number }) {
  const router = useRouter();
  const { language } = useLanguage();
  const s = useThemeStyles(createStyles);
  const meta = [
    item.place,
    item.ch > 0 && (language === 'fr' ? `${item.ch} ch` : language === 'en' ? `${item.ch} bed` : `${item.ch} غرفة`),
    item.sdb > 0 && (language === 'fr' ? `${item.sdb} sdb` : language === 'en' ? `${item.sdb} bath` : `${item.sdb} حمّام`),
    item.m2 > 0 && `${item.m2} m²`,
  ].filter(Boolean).join(' · ');
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={[s.card, { width }]}
      onPress={() => router.push(`/bien/${item.id}` as never)}
    >
      <LinearGradient colors={item.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.photo}>
        <ListingImage
          uri={item.images?.[0]}
          style={StyleSheet.absoluteFill}
          fallback={<Text style={s.house}>⌂</Text>}
        />
        <Heart id={item.id} />
      </LinearGradient>
      <View style={s.body}>
        <Text style={s.price}>{formatListingPrice(item.priceNum, item.mode, language)}</Text>
        <Text style={s.title} numberOfLines={1}>{item.title}</Text>
        <Text style={s.meta} numberOfLines={1}>
          {meta}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// Carte compacte (listes)
export function ListingRow({ item }: { item: Listing }) {
  const router = useRouter();
  const { language } = useLanguage();
  const s = useThemeStyles(createStyles);
  const meta = [
    item.place,
    item.ch > 0 && (language === 'fr' ? `${item.ch} ch` : language === 'en' ? `${item.ch} bed` : `${item.ch} غرفة`),
    item.m2 > 0 && `${item.m2} m²`,
  ].filter(Boolean).join(' · ');
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      style={s.row}
      onPress={() => router.push(`/bien/${item.id}` as never)}
    >
      <LinearGradient colors={item.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.thumb}>
        <ListingImage
          uri={item.images?.[0]}
          style={StyleSheet.absoluteFill}
          fallback={<Text style={{ fontSize: 34, color: 'rgba(255,255,255,0.5)' }}>⌂</Text>}
        />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <Text style={s.price}>{formatListingPrice(item.priceNum, item.mode, language)}</Text>
        <Text style={s.title} numberOfLines={1}>{item.title}</Text>
        <Text style={s.meta} numberOfLines={1}>
          {meta}
        </Text>
      </View>
      <Heart id={item.id} size={34} />
    </TouchableOpacity>
  );
}

const createStyles = (C: ThemeColors) => StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 20, overflow: 'hidden', marginRight: 14 },
  photo: { height: 150, alignItems: 'center', justifyContent: 'center' },
  house: { fontSize: 60, color: 'rgba(255,255,255,0.5)' },
  heart: {
    position: 'absolute', top: 10, right: 10, backgroundColor: C.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  body: { padding: 14 },
  price: { fontFamily: 'Poppins_700Bold', fontSize: 17, color: C.orange },
  title: { fontFamily: 'Inter_600SemiBold', fontSize: 15, color: C.text, marginTop: 2 },
  meta: { fontFamily: 'Inter_400Regular', fontSize: 12, color: C.muted, marginTop: 4 },
  row: {
    flexDirection: 'row', gap: 12, backgroundColor: C.surface, borderRadius: 18,
    padding: 10, marginBottom: 12, alignItems: 'center',
  },
  thumb: { width: 84, height: 84, borderRadius: 14, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
});
