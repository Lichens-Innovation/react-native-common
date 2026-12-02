import type { EnumOptionDisplay } from '@lichens-innovation/ts-common/rjsf';
import { useMemo, type FunctionComponent } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from 'react-native-paper';
import { useAppTheme, type AppTheme } from '../../../theme';
import { RjsfDisplayLabel } from './display-label';

export interface ChoiceButtonsProps {
  label?: string;
  labelColor?: string;
  options: EnumOptionDisplay[];
  value?: string;
  disabled: boolean;
  hasError: boolean;
  onSelect: (value: string) => void;
}

/**
 * A single choice drawn as a row of segmented buttons (`ui:options.display: "buttons"`): a grey track,
 * the selected button raised on it. Meant for up to four short options; the caller falls back to the
 * dropdown above that, so the row never scrolls.
 */
export const ChoiceButtons: FunctionComponent<ChoiceButtonsProps> = ({
  label,
  labelColor,
  options,
  value,
  disabled,
  hasError,
  onSelect,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();

  return (
    <View style={styles.widgetBlock}>
      <RjsfDisplayLabel label={label} color={labelColor} style={styles.label} />
      <View style={[styles.track, hasError ? { borderColor: theme.colors.error } : null]}>
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onSelect(opt.value)}
              disabled={disabled}
              accessibilityRole="radio"
              accessibilityLabel={opt.label}
              accessibilityState={{ checked: selected, disabled }}
              style={[styles.button, selected ? styles.selected : null]}
            >
              <Text
                variant="labelLarge"
                numberOfLines={2}
                style={[styles.text, { color: selected ? theme.colors.onSurface : theme.colors.onSurfaceVariant }]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

const useStyles = () => {
  const theme = useAppTheme();
  return useMemo(() => buildStyles(theme), [theme]);
};

const buildStyles = (theme: AppTheme) =>
  StyleSheet.create({
    widgetBlock: {
      marginVertical: theme.spacing(0.5),
    },
    label: {
      marginBottom: theme.spacing(1),
    },
    track: {
      flexDirection: 'row',
      gap: theme.spacing(0.5),
      padding: theme.spacing(0.5),
      borderRadius: 12,
      borderWidth: 1,
      borderColor: 'transparent',
      backgroundColor: theme.colors.surfaceVariant,
    },
    button: {
      flex: 1,
      minHeight: 44,
      paddingHorizontal: theme.spacing(0.5),
      borderRadius: 9,
      alignItems: 'center',
      justifyContent: 'center',
    },
    selected: {
      backgroundColor: theme.colors.surface,
      shadowColor: theme.colors.shadow,
      shadowOpacity: 0.15,
      shadowRadius: 3,
      shadowOffset: { width: 0, height: 1 },
      elevation: 2,
    },
    text: {
      fontWeight: '600',
      textAlign: 'center',
    },
  });
