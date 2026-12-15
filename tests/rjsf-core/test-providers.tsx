import { LIGHT_THEME, SnackbarContext } from '@lib';
import type { PropsWithChildren } from 'react';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 400, height: 800 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export const showSnackbarMessageMock = jest.fn();

export const TestProviders = ({ children }: PropsWithChildren) => (
  <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
    <PaperProvider theme={LIGHT_THEME}>
      <SnackbarContext.Provider value={{ showSnackbarMessage: showSnackbarMessageMock }}>
        {children}
      </SnackbarContext.Provider>
    </PaperProvider>
  </SafeAreaProvider>
);
