import { act, renderHook } from '@testing-library/react-native';
import { useTimeoutToggle } from '@lib';

const TIMEOUT_MS = 500;

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

describe('use-timeout-toggle', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('is loading from start until the timeout', async () => {
    // arrange
    const { result } = await renderHook(() => useTimeoutToggle(TIMEOUT_MS));
    const isInitiallyLoading = result.current[0];

    // act
    await act(async () => result.current[1]());
    const isLoadingAfterStart = result.current[0];
    await advance(TIMEOUT_MS - 1);
    const isLoadingJustBefore = result.current[0];
    await advance(1);

    // assert
    expect(isInitiallyLoading).toBe(false);
    expect(isLoadingAfterStart).toBe(true);
    expect(isLoadingJustBefore).toBe(true);
    expect(result.current[0]).toBe(false);
  });

  it('toggles again when restarted while loading, with a single pending timeout', async () => {
    // arrange
    const { result } = await renderHook(() => useTimeoutToggle(TIMEOUT_MS));
    await act(async () => result.current[1]());
    await advance(TIMEOUT_MS - 1);

    // act
    await act(async () => result.current[1]());
    const isLoadingAfterRestart = result.current[0];
    await advance(TIMEOUT_MS - 1);
    const isLoadingJustBefore = result.current[0];
    await advance(1);
    const isLoadingAfterTimeout = result.current[0];
    await advance(TIMEOUT_MS * 2);

    // assert
    expect([isLoadingAfterRestart, isLoadingJustBefore, isLoadingAfterTimeout]).toEqual([false, false, true]);
    expect(result.current[0]).toBe(true);
  });

  it('cancels the pending timeout on unmount', async () => {
    // arrange
    const setTimeoutSpy = jest.spyOn(globalThis, 'setTimeout');
    const clearTimeoutSpy = jest.spyOn(globalThis, 'clearTimeout');
    const { result, unmount } = await renderHook(() => useTimeoutToggle(TIMEOUT_MS));
    await act(async () => result.current[1]());
    const callIndex = setTimeoutSpy.mock.calls.findIndex(([, delay]) => delay === TIMEOUT_MS);
    const pendingTimeout: unknown = setTimeoutSpy.mock.results[callIndex]?.value;

    // act
    await unmount();

    // assert
    expect(pendingTimeout).toBeDefined();
    expect(clearTimeoutSpy).toHaveBeenCalledWith(pendingTimeout);
  });

  it('unmounts cleanly when never started', async () => {
    // arrange
    const { unmount } = await renderHook(() => useTimeoutToggle(TIMEOUT_MS));

    // act
    const unmounting = unmount();

    // assert
    await expect(unmounting).resolves.toBeUndefined();
  });
});
