import type { MapCoordinate, MapListingMarker } from './real-map.types';

type MapMode = 'browse' | 'pick';

type MapHtmlOptions = {
  mode: MapMode;
  listings: MapListingMarker[];
  initialCenter: MapCoordinate;
  selectedCoordinate?: MapCoordinate | null;
};

export function createRealMapHtml({
  mode,
  listings,
  initialCenter,
  selectedCoordinate,
}: MapHtmlOptions): string {
  const config = JSON.stringify({
    mode,
    listings,
    initialCenter,
    selectedCoordinate: selectedCoordinate ?? null,
  }).replace(/</g, '\\u003c');

  return `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
    <style>
      html, body, #map { width: 100%; height: 100%; margin: 0; padding: 0; }
      .price-marker { background: transparent; border: 0; }
      .price-marker span {
        display: block; padding: 5px 9px; border: 2px solid #208AEF; border-radius: 18px;
        background: #fff; color: #1558A6; font: 600 12px Arial, sans-serif; white-space: nowrap;
        box-shadow: 0 2px 6px rgba(0,0,0,.2);
      }
      .leaflet-marker-icon.pin-marker { filter: hue-rotate(135deg) saturate(1.5); }
      .leaflet-control-attribution { font-size: 9px !important; }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <script>
      (function () {
        const config = ${config};
        const mapOptions = { zoomControl: true };
        if (config.mode === 'pick') {
          Object.assign(mapOptions, {
            maxBounds: [[30.2, 7.5], [37.5, 11.6]],
            maxBoundsViscosity: 0.8,
            minZoom: 6,
          });
        }
        const map = L.map('map', mapOptions).setView(
          [config.initialCenter.latitude, config.initialCenter.longitude], 8
        );
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }).addTo(map);
        const send = (message) => {
          const value = JSON.stringify(message);
          if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(value);
          else window.parent.postMessage(value, '*');
        };
        const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
          '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
        })[character]);

        if (config.mode === 'pick') {
          let pin = null;
          if (config.selectedCoordinate) {
            pin = L.marker([
              config.selectedCoordinate.latitude, config.selectedCoordinate.longitude,
            ], { keyboard: false }).addTo(map);
          }
          map.on('click', (event) => {
            if (
              event.latlng.lat < 30.2 || event.latlng.lat > 37.5 ||
              event.latlng.lng < 7.5 || event.latlng.lng > 11.6
            ) return;
            const coordinate = {
              latitude: event.latlng.lat,
              longitude: event.latlng.lng,
            };
            if (pin) pin.setLatLng(event.latlng);
            else pin = L.marker(event.latlng, { keyboard: false }).addTo(map);
            send({ type: 'coordinate', ...coordinate });
          });
          return;
        }

        config.listings.forEach((listing) => {
          const icon = L.divIcon({
            className: 'price-marker',
            html: '<span>' + escapeHtml(listing.price) + '</span>',
            iconSize: null,
          });
          L.marker([listing.latitude, listing.longitude], { icon, keyboard: false })
            .addTo(map)
            .on('click', () => send({ type: 'listing', id: listing.id }));
        });
      })();
    </script>
  </body>
</html>`;
}

export function handleRealMapMessage(
  data: string,
  onSelectListing?: (id: string) => void,
  onCoordinateChange?: (coordinate: MapCoordinate) => void,
): void {
  let message: { type?: unknown; id?: unknown; latitude?: unknown; longitude?: unknown };
  try {
    message = JSON.parse(data);
  } catch {
    return;
  }

  if (message.type === 'listing' && typeof message.id === 'string') {
    onSelectListing?.(message.id);
  } else if (
    message.type === 'coordinate' &&
    typeof message.latitude === 'number' &&
    Number.isFinite(message.latitude) &&
    message.latitude >= -90 &&
    message.latitude <= 90 &&
    typeof message.longitude === 'number' &&
    Number.isFinite(message.longitude) &&
    message.longitude >= -180 &&
    message.longitude <= 180
  ) {
    onCoordinateChange?.({ latitude: message.latitude, longitude: message.longitude });
  }
}
