import { render, type RenderResult } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { TestProviders } from './test-providers';

const NOISY_WARNINGS = [/none of the required icon libraries are installed/];

// React Native provides requestIdleCallback at runtime; the Jest environment does not (used by SnackbarProvider) habit-hooks-disable non-essential-comment
if (typeof globalThis.requestIdleCallback !== 'function') {
  Object.assign(globalThis, { requestIdleCallback: (callback: () => void) => setTimeout(callback, 0) });
}

// eslint-disable-next-line no-console -- keeps the real console.warn to forward non-noisy warnings
const originalWarn = console.warn;
beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
    const [first] = args;
    if (typeof first === 'string' && NOISY_WARNINGS.some((pattern) => pattern.test(first))) {
      return;
    }
    originalWarn(...args);
  });
});

afterEach(() => {
  jest.restoreAllMocks();
});

export const renderWithProviders = (ui: ReactElement): Promise<RenderResult> => render(ui, { wrapper: TestProviders });

// Paper icons render a hidden "□" glyph under Jest (no icon font installed) habit-hooks-disable non-essential-comment
export const ICON_GLYPH = '□';
