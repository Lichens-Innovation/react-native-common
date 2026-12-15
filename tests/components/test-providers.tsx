import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import type { PropsWithChildren } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LIGHT_THEME, SnackbarProvider } from '@lib';

export const TEST_THEME = LIGHT_THEME;

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

export const TestProviders = ({ children }: PropsWithChildren) => (
  <GestureHandlerRootView>
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <PaperProvider theme={TEST_THEME}>
        <BottomSheetModalProvider>
          <SnackbarProvider>{children}</SnackbarProvider>
        </BottomSheetModalProvider>
      </PaperProvider>
    </SafeAreaProvider>
  </GestureHandlerRootView>
);
