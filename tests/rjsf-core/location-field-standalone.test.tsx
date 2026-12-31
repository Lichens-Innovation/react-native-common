import type { FieldProps } from '@rjsf/utils';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Location from 'expo-location';
import { LocationField } from '../../src/components/rjsf/fields/location-field';
import { renderWithProviders } from './render-with-providers';

const renderStandalone = async (props: Partial<FieldProps> = {}) => {
  const onChange = jest.fn();
  const fieldProps = { schema: { type: 'object' }, onChange, ...props } as unknown as FieldProps;
  await renderWithProviders(<LocationField {...fieldProps} />);
  return { onChange };
};

describe('location-field-standalone', () => {
  describe('LocationField outside an rjsf form', () => {
    beforeEach(() => {
      jest.mocked(Location.requestForegroundPermissionsAsync).mockResolvedValue({ status: 'granted' } as never);
      jest
        .mocked(Location.getCurrentPositionAsync)
        .mockResolvedValue({ coords: { latitude: 45.5, longitude: -73.5 } } as never);
    });

    it.each`
      id           | expectedId
      ${'my-id'}   | ${'my-id'}
      ${undefined} | ${'locationField'}
    `('writes a [longitude, latitude] point under id $expectedId', async ({ id, expectedId }) => {
      // arrange
      const { onChange } = await renderStandalone({ id });

      // act
      await fireEvent.press(screen.getByText('location.useGps'));

      // assert
      await waitFor(() =>
        expect(onChange).toHaveBeenCalledWith(
          { coordinates: { type: 'Point', coordinates: [-73.5, 45.5] } },
          [],
          undefined,
          expectedId
        )
      );
    });
  });
});
