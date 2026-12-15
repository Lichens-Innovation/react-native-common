import {
  buildRegion,
  geoJsonPointToLatLng,
  type GeoJsonPoint,
} from '../../src/components/map/location-picker-modal.utils';

describe('location-picker-modal utils', () => {
  it('should swap GeoJSON [longitude, latitude] into a LatLng', () => {
    // arrange
    const point: GeoJsonPoint = { type: 'Point', coordinates: [-73.5, 45.5] };

    // act
    const result = geoJsonPointToLatLng(point);

    // assert
    expect(result).toEqual({ latitude: 45.5, longitude: -73.5 });
  });

  it.each`
    scenario                     | point
    ${'null'}                    | ${null}
    ${'undefined'}               | ${undefined}
    ${'another geometry type'}   | ${{ type: 'Polygon', coordinates: [1, 2] }}
    ${'non-array coordinates'}   | ${{ type: 'Point', coordinates: 'nope' }}
    ${'a missing coordinate'}    | ${{ type: 'Point', coordinates: [1] }}
    ${'non-numeric coordinates'} | ${{ type: 'Point', coordinates: ['1', '2'] }}
  `('should return null for $scenario', ({ point }) => {
    // act
    const result = geoJsonPointToLatLng(point as GeoJsonPoint);

    // assert
    expect(result).toBeNull();
  });

  it('should build a region centred on the coordinate', () => {
    // act
    const result = buildRegion({ latitude: 45.5, longitude: -73.5 });

    // assert
    expect(result).toEqual({ latitude: 45.5, longitude: -73.5, latitudeDelta: 0.005, longitudeDelta: 0.005 });
  });
});
