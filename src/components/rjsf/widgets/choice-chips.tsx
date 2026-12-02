import type { EnumOptionDisplay } from '@lichens-innovation/ts-common/rjsf';
import { useMemo, type FunctionComponent } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, Text } from 'react-native-paper';
import { useAppTheme, type AppTheme } from '../../../theme';
import { RjsfDisplayLabel } from './display-label';

export interface ChoiceChipsProps {
  label?: string;
  labelColor?: string;
  options: EnumOptionDisplay[];
  selected: string[];
  /** One chip on at a time (radio semantics) instead of any number of them (checkbox semantics). */
  single: boolean;
  disabled: boolean;
  /** Values that cannot be turned on right now (a multiple choice at its `maxItems`). */
  isBlocked?: (value: string) => boolean;
  hasError: boolean;
  onToggle: (value: string) => void;
}

const CHECK_ICON_SIZE = 18;

/**
 * Wrapping toggle chips (`ui:options.display: "chips"`), for a multiple choice or a single one. A chip
 * that is on takes the secondary container colour and a check mark. Plain views, like the Yes/No
 * choices: no animation or ripple to set up for each chip.
 */
export const ChoiceChips: FunctionComponent<ChoiceChipsProps> = ({
  label,
  labelColor,
  options,
  selected,
  single,
  disabled,
  isBlocked,
  hasError,
  onToggle,
}) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const role = single ? 'radio' : 'checkbox';

  return (
    <View style={styles.widgetBlock}>
      <RjsfDisplayLabel label={label} color={labelColor} style={styles.label} />
      <View style={styles.chips}>
        {options.map((opt) => {
          const isOn = selected.includes(opt.value);
          const chipDisabled = disabled || (!isOn && Boolean(isBlocked?.(opt.value)));
          const textColor = isOn ? theme.colors.onSecondaryContainer : theme.colors.onSurfaceVariant;
          const borderColor = hasError ? theme.colors.error : theme.colors.outlineVariant;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onToggle(opt.value)}
              disabled={chipDisabled}
              accessibilityRole={role}
              accessibilityLabel={opt.label}
              accessibilityState={{ checked: isOn, disabled: chipDisabled }}
              style={[styles.chip, isOn ? styles.chipOn : { borderColor }]}
            >
              {isOn ? <Icon source="check" size={CHECK_ICON_SIZE} color={textColor} /> : null}
              <Text variant="labelLarge" style={[styles.text, { color: textColor }]}>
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
    chips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: theme.spacing(1),
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing(0.75),
      minHeight: 44,
      paddingHorizontal: theme.spacing(2),
      borderRadius: 22,
      borderWidth: 1,
    },
    chipOn: {
      borderColor: theme.colors.secondaryContainer,
      backgroundColor: theme.colors.secondaryContainer,
    },
    text: {
      fontWeight: '600',
    },
  });
