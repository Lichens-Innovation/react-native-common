import { createGeoJsonPoint } from '../../src/components/rjsf/fields/location-field.utils';

describe('location-field.utils', () => {
  describe('createGeoJsonPoint', () => {
    it('should store coordinates in GeoJSON [longitude, latitude] order', () => {
      // act
      const result = createGeoJsonPoint(45.5, -73.5);

      // assert
      expect(result).toEqual({ type: 'Point', coordinates: [-73.5, 45.5] });
    });
  });
});
