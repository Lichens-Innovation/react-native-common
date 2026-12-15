import type { LatLng, Region } from 'react-native-maps';

export interface GeoJsonPoint {
  type: 'Point';
  /** [longitude, latitude] — GeoJSON spec order habit-hooks-disable non-essential-comment */
  coordinates: [number, number];
}

export const geoJsonPointToLatLng = (point?: GeoJsonPoint | null): LatLng | null => {
  if (!point || point.type !== 'Point' || !Array.isArray(point.coordinates) || point.coordinates.length !== 2) {
    return null;
  }
  const [longitude, latitude] = point.coordinates;
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null;
  return { latitude, longitude };
};

const REGION_DELTA = 0.005;

export const buildRegion = (coord: LatLng): Region => ({
  ...coord,
  latitudeDelta: REGION_DELTA,
  longitudeDelta: REGION_DELTA,
});
