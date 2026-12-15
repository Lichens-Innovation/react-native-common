import type { GeoJsonPoint } from '../../map/location-picker-modal.utils';

export const createGeoJsonPoint = (lat: number, lng: number): GeoJsonPoint => ({
  type: 'Point',
  coordinates: [lng, lat],
});
