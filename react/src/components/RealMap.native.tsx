import { useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';
import { createRealMapHtml, handleRealMapMessage } from './real-map-utils';
import type { MapCoordinate, MapListingMarker, RealMapProps } from './real-map.types';

const TUNIS_CENTER: MapCoordinate = { latitude: 36.8065, longitude: 10.1815 };
const EMPTY_LISTINGS: MapListingMarker[] = [];

export default function RealMap({
  style,
  mode = 'browse',
  listings = EMPTY_LISTINGS,
  initialCenter = TUNIS_CENTER,
  selectedCoordinate = null,
  onSelectListing,
  onCoordinateChange,
}: RealMapProps) {
  const [firstSelectedCoordinate] = useState(() => selectedCoordinate);
  const html = useMemo(
    () => createRealMapHtml({ mode, listings, initialCenter, selectedCoordinate: firstSelectedCoordinate }),
    [mode, listings, initialCenter, firstSelectedCoordinate],
  );

  return (
    <WebView
      style={[styles.map, style]}
      source={{ html }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      onMessage={(event) =>
        handleRealMapMessage(event.nativeEvent.data, onSelectListing, onCoordinateChange)
      }
    />
  );
}

const styles = StyleSheet.create({
  map: { flex: 1, backgroundColor: '#E8EEF4' },
});
