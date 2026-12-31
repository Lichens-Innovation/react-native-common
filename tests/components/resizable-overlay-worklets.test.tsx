import { Text } from 'react-native';
import { ResizableOverlayView } from '@lib';
import {
  computeOverlayHandlePosition,
  fitOverlayToAspectRatio,
} from '../../src/components/layout/resizable/overlay/resizable-overlay-view.utils';
import { renderWithProviders } from './render-with-providers';

interface Worklet {
  __workletHash?: number;
  __closure?: unknown[];
}

type StyleUpdater = () => object;

interface ReanimatedMock {
  useAnimatedStyle: (updater: StyleUpdater) => object;
}

const mockStyleUpdaters: StyleUpdater[] = [];

jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual<ReanimatedMock>('react-native-reanimated/mock');
  return {
    ...mock,
    useAnimatedStyle: (updater: StyleUpdater) => {
      mockStyleUpdaters.push(updater);
      return mock.useAnimatedStyle(updater);
    },
  };
});

const isWorklet = (candidate: unknown): boolean => !!(candidate as Worklet).__workletHash;

// jest --coverage injects a counter function into every instrumented function habit-hooks-disable non-essential-comment
const COVERAGE_COUNTER_PATTERN = /^cov_/;

// the mocked Reanimated functions (withSpring…) are worklets on a device habit-hooks-disable non-essential-comment
const isReanimatedFunction = (captured: unknown): boolean =>
  Object.values(jest.requireMock<object>('react-native-reanimated')).includes(captured);

// Jest runs worklets as plain functions, so it never sees the crash a device gets when the UI thread calls a non-worklet. habit-hooks-disable non-essential-comment
const nonWorkletCallsIn = (worklet: unknown): string[] =>
  ((worklet as Worklet).__closure ?? [])
    .filter(
      (captured): captured is () => unknown =>
        typeof captured === 'function' && !isWorklet(captured) && !isReanimatedFunction(captured)
    )
    .map(({ name }) => name)
    .filter((name) => !COVERAGE_COUNTER_PATTERN.test(name));

describe('resizable-overlay-worklets', () => {
  describe('ResizableOverlayView worklets', () => {
    it.each`
      name                              | worklet
      ${'fitOverlayToAspectRatio'}      | ${fitOverlayToAspectRatio}
      ${'computeOverlayHandlePosition'} | ${computeOverlayHandlePosition}
    `('$name only calls worklets', ({ worklet }) => {
      // act
      const nonWorkletCalls = nonWorkletCallsIn(worklet);

      // assert
      expect(isWorklet(worklet)).toBe(true);
      expect(nonWorkletCalls).toEqual([]);
    });

    it('the animated styles only call worklets', async () => {
      // act
      await renderWithProviders(
        <ResizableOverlayView foregroundContent={<Text>front</Text>} backgroundContent={<Text>back</Text>} />
      );

      // assert
      expect(mockStyleUpdaters.length).toBeGreaterThanOrEqual(2);
      expect(mockStyleUpdaters.every(isWorklet)).toBe(true);
      expect(mockStyleUpdaters.flatMap(nonWorkletCallsIn)).toEqual([]);
    });

    it.each`
      scenario                   | aspectRatio  | overlayHeight | expected
      ${'no aspect ratio'}       | ${undefined} | ${100}        | ${{ height: 100 }}
      ${'fits the container'}    | ${2}         | ${100}        | ${{ height: 100, width: 200 }}
      ${'wider than container'}  | ${4}         | ${100}        | ${{ height: 75, width: 300 }}
      ${'never below minHeight'} | ${30}        | ${100}        | ${{ height: 20, width: 300 }}
    `('sizes the overlay: $scenario', ({ aspectRatio, overlayHeight, expected }) => {
      // act
      const size = fitOverlayToAspectRatio({ overlayHeight, containerWidth: 300, minHeight: 20, aspectRatio });

      // assert
      expect(size).toStrictEqual(expected);
    });
  });
});
