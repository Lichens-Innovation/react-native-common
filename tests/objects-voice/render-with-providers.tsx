import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { TestProviders } from './test-providers';

export const renderWithProviders = (ui: ReactElement) => render(ui, { wrapper: TestProviders });
