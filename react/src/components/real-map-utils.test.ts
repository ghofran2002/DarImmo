import { describe, expect, it, vi } from 'vitest';
import { createRealMapHtml, handleRealMapMessage } from './real-map-utils';

describe('OpenStreetMap integration', () => {
  it('renders actual listing coordinates on OpenStreetMap tiles', () => {
    const html = createRealMapHtml({
      mode: 'browse',
      initialCenter: { latitude: 36.8, longitude: 10.1 },
      listings: [{
        id: 'listing-1',
        title: 'Appartement',
        price: '120 000 DT',
        latitude: 36.81,
        longitude: 10.18,
      }],
    });

    expect(html).toContain('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(html).toContain('"latitude":36.81,"longitude":10.18');
    expect(html).toContain('120 000 DT');
  });

  it('forwards map selections and rejects invalid coordinates', () => {
    const onSelectListing = vi.fn();
    const onCoordinateChange = vi.fn();

    handleRealMapMessage('{"type":"listing","id":"listing-1"}', onSelectListing, onCoordinateChange);
    handleRealMapMessage('{"type":"coordinate","latitude":36.8,"longitude":10.1}', onSelectListing, onCoordinateChange);
    handleRealMapMessage('{"type":"coordinate","latitude":91,"longitude":10.1}', onSelectListing, onCoordinateChange);

    expect(onSelectListing).toHaveBeenCalledWith('listing-1');
    expect(onCoordinateChange).toHaveBeenCalledTimes(1);
    expect(onCoordinateChange).toHaveBeenCalledWith({ latitude: 36.8, longitude: 10.1 });
  });
});
