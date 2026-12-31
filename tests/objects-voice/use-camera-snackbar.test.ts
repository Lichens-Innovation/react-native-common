import { act, renderHook } from '@testing-library/react-native';
import { Animated } from 'react-native';
import { useCameraSnackbar } from '../../src/components/objects/camera/use-camera-snackbar';

const VISIBLE_MS = 3000;

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

describe('use-camera-snackbar', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    // animations finish at once, so only the visibility timer is left to observe habit-hooks-disable non-essential-comment
    jest.spyOn(Animated, 'timing').mockImplementation(
      () =>
        ({
          start: (onEnd?: (result: { finished: boolean }) => void) => onEnd?.({ finished: true }),
        }) as Animated.CompositeAnimation
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('hides the message after its visible time', async () => {
    // arrange
    const { result } = await renderHook(() => useCameraSnackbar());

    // act
    await act(async () => result.current.show('saved'));
    await advance(VISIBLE_MS - 1);
    const messageJustBefore = result.current.message;
    await advance(1);

    // assert
    expect(messageJustBefore).toBe('saved');
    expect(result.current.message).toBeNull();
  });

  it('gives a new message its full visible time', async () => {
    // arrange
    const { result } = await renderHook(() => useCameraSnackbar());
    await act(async () => result.current.show('first'));
    await advance(VISIBLE_MS - 1);

    // act
    await act(async () => result.current.show('second'));
    await advance(VISIBLE_MS - 1);
    const messageJustBefore = result.current.message;
    await advance(1);

    // assert
    expect(messageJustBefore).toBe('second');
    expect(result.current.message).toBeNull();
  });

  it('cancels the pending hide on unmount', async () => {
    // arrange
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
    const clearTimeoutSpy = jest.spyOn(globalThis, 'clearTimeout');
    const { result, unmount } = await renderHook(() => useCameraSnackbar());
    await act(async () => result.current.show('saved'));
    const callIndex = setTimeoutSpy.mock.calls.findIndex(([, delay]) => delay === VISIBLE_MS);
    const pendingHide: unknown = setTimeoutSpy.mock.results[callIndex]?.value;

    // act
    await unmount();

    // assert
    expect(pendingHide).toBeDefined();
    expect(clearTimeoutSpy).toHaveBeenCalledWith(pendingHide);
  });
});
