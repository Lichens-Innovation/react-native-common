import { render, type RenderResult } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { TestProviders } from './test-providers';

export const renderWithProviders = (ui: ReactElement): Promise<RenderResult> => render(ui, { wrapper: TestProviders });
