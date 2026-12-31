import { act, render, screen } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { showSnackbarGlobal, SnackbarProvider } from '@lib';
import './render-with-providers';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

// no SnackbarProvider here: an outer one would register itself after those under test habit-hooks-disable non-essential-comment
const PaperOnly = ({ children }: PropsWithChildren) => (
  <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
    <PaperProvider>{children}</PaperProvider>
  </SafeAreaProvider>
);

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });

describe('snackbar-provider-replacement', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps the latest provider registered when an older one unmounts', async () => {
    // arrange
    const { rerender } = await render(
      <>
        <SnackbarProvider key="older">{null}</SnackbarProvider>
        <SnackbarProvider key="latest">{null}</SnackbarProvider>
      </>,
      { wrapper: PaperOnly }
    );

    // act
    await rerender(
      <>
        <SnackbarProvider key="latest">{null}</SnackbarProvider>
      </>
    );
    await act(async () => showSnackbarGlobal('Still works'));
    await advance(1);

    // assert
    expect(screen.getByText('Still works')).toBeOnTheScreen();
  });
});
