import { screen, waitFor } from '@testing-library/react-native';
import { logger } from '@lib';
import ObjectThumbnail from '../../src/components/objects/object-thumbnail';
import { renderWithProviders } from './render-with-providers';

const mockGetThumbnailUri = jest.fn();

jest.mock(
  'react-native-paper/lib/commonjs/components/MaterialCommunityIcon',
  () => jest.requireActual<typeof import('./paper-icon-mock')>('./paper-icon-mock').paperIconMock
);
jest.mock('expo-image', () => jest.requireActual<typeof import('./media-mocks')>('./media-mocks').expoImageMock);
jest.mock('../../src/utils/object.utils', () => ({
  ...jest.requireActual<object>('../../src/utils/object.utils'),
  getThumbnailUri: (...args: unknown[]) => mockGetThumbnailUri(...args),
}));

describe('object-thumbnail', () => {
  beforeEach(() => {
    mockGetThumbnailUri.mockReset().mockResolvedValue('file:///thumb.jpg');
  });

  it.each`
    uri                | icon                          | thumbnailRequests
    ${'file:///a.mp4'} | ${'icon-play-circle-outline'} | ${1}
    ${'file:///a.mp3'} | ${'icon-music-note'}          | ${0}
  `('shows $icon for $uri', async ({ uri, icon, thumbnailRequests }) => {
    // act
    await renderWithProviders(<ObjectThumbnail uri={uri} onPress={jest.fn()} />);

    // assert
    expect(screen.getByLabelText(icon)).toBeOnTheScreen();
    expect(mockGetThumbnailUri).toHaveBeenCalledTimes(thumbnailRequests);
  });

  it('shows no play icon for an image', async () => {
    // act
    await renderWithProviders(<ObjectThumbnail uri="file:///a.jpg" onPress={jest.fn()} />);

    // assert
    expect(screen.queryByLabelText(/^icon-/)).toBeNull();
  });

  it('logs a thumbnail failure', async () => {
    // arrange
    const failure = new Error('no frame');
    mockGetThumbnailUri.mockRejectedValue(failure);
    const errorSpy = jest.spyOn(logger, 'error');

    // act
    await renderWithProviders(<ObjectThumbnail uri="file:///a.mp4" onPress={jest.fn()} />);

    // assert
    await waitFor(() =>
      expect(errorSpy).toHaveBeenCalledWith('[ObjectThumbnail] Failed to generate video thumbnail', failure)
    );
  });
});
