import type { StyleProp, ViewStyle } from 'react-native';

export type MapCoordinate = {
  latitude: number;
  longitude: number;
};

export type MapListingMarker = MapCoordinate & {
  id: string;
  title: string;
  price: string;
};

export type RealMapProps = {
  style?: StyleProp<ViewStyle>;
  mode?: 'browse' | 'pick';
  listings?: MapListingMarker[];
  initialCenter?: MapCoordinate;
  selectedCoordinate?: MapCoordinate | null;
  onSelectListing?: (id: string) => void;
  onCoordinateChange?: (coordinate: MapCoordinate) => void;
};
