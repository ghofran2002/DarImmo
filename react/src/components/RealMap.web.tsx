import { createElement, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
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
  const frame = useRef<HTMLIFrameElement>(null);
  const [firstSelectedCoordinate] = useState(() => selectedCoordinate);
  const html = useMemo(
    () => createRealMapHtml({ mode, listings, initialCenter, selectedCoordinate: firstSelectedCoordinate }),
    [mode, listings, initialCenter, firstSelectedCoordinate],
  );

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (frame.current?.contentWindow !== event.source || typeof event.data !== 'string') return;
      handleRealMapMessage(event.data, onSelectListing, onCoordinateChange);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [onSelectListing, onCoordinateChange]);

  return (
    <View style={[styles.container, style]}>
      {createElement('iframe', {
        ref: frame,
        srcDoc: html,
        title: 'Carte OpenStreetMap',
        style: { width: '100%', height: '100%', border: 0, display: 'block' },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
});
