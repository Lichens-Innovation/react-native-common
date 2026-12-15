import { LIGHT_THEME } from '@lib';
import type { PropsWithChildren } from 'react';
import { Text } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const INITIAL_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

// paper has no icon font under Jest: expose each icon by name so tests can query it habit-hooks-disable non-essential-comment
interface LabelledIconProps {
  name: string;
}

const renderLabelledIcon = ({ name }: LabelledIconProps) => <Text accessibilityLabel={`icon-${name}`} />;

const PAPER_SETTINGS = { icon: renderLabelledIcon };

export const TestProviders = ({ children }: PropsWithChildren) => (
  <SafeAreaProvider initialMetrics={INITIAL_METRICS}>
    <PaperProvider theme={LIGHT_THEME} settings={PAPER_SETTINGS}>
      {children}
    </PaperProvider>
  </SafeAreaProvider>
);
