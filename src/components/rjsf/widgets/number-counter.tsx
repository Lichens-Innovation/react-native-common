import { isNullish } from '@lichens-innovation/ts-common';
import { useMemo, type FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, TextInput, View, type KeyboardTypeOptions } from 'react-native';
import { Icon, Text } from 'react-native-paper';
import { useAppTheme, type AppTheme } from '../../../theme';
import { RjsfDisplayLabel } from './display-label';

export interface CounterBounds {
  minimum?: number;
  maximum?: number;
}

// Keeps 0.1 + 1 reading 1.1, not 1.1000000000000001.
const roundStep = (value: number): number => Math.round(value * 1e9) / 1e9;

const isOutside = (value: number, { minimum, maximum }: CounterBounds): boolean =>
  (!isNullish(minimum) && value < minimum) || (!isNullish(maximum) && value > maximum);

/**
 * The value one step of `delta` away from `current`, or undefined when that step would leave the
 * schema's bounds. An empty field counts from 0, so + gives 1 and − gives −1, except that + starts on
 * a minimum above 1 (3 on a 3-to-5 scale) and − on a maximum below −1. Any other first step outside
 * the bounds (+ under a maximum of 0) is refused like every other step.
 */
export const stepCounterValue = (
  current: number | undefined,
  delta: 1 | -1,
  bounds: CounterBounds
): number | undefined => {
  if (isNullish(current)) {
    const first = delta === 1 ? Math.max(1, bounds.minimum ?? 1) : Math.min(-1, bounds.maximum ?? -1);
    return isOutside(first, bounds) ? undefined : first;
  }
  const next = roundStep(current + delta);
  return isOutside(next, bounds) ? undefined : next;
};

export interface NumberCounterProps {
  label?: string;
  labelColor?: string;
  text: string;
  unit?: string;
  placeholder?: string;
  keyboardType: KeyboardTypeOptions;
  canDecrease: boolean;
  canIncrease: boolean;
  /** Disabled or read-only: the value stays visible, nothing can be tapped or typed. */
  locked: boolean;
  hasError: boolean;
  onChangeText: (text: string) => void;
  onStep: (delta: 1 | -1) => void;
  onFocus: () => void;
  onBlur: () => void;
}

const STEP_BUTTON_SIZE = 52;

type StepButtonProps = {
  icon: 'minus' | 'plus';
  label: string;
  disabled: boolean;
  onPress: () => void;
};

const StepButton: FunctionComponent<StepButtonProps> = ({ icon, label, disabled, onPress }) => {
  const theme = useAppTheme();
  const styles = useStyles();
  const color = disabled ? theme.colors.onSurfaceDisabled : theme.colors.onSecondaryContainer;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.stepButton, disabled ? styles.stepButtonDisabled : null]}
    >
      <Icon source={icon} size={24} color={color} />
    </Pressable>
  );
};

/**
 * A number drawn as − / value / + (`ui:options.display: "counter"`). The value stays typeable; the
 * caller (NumberWidget) owns the text, its filtering and parsing, so the counter only draws.
 */
export const NumberCounter: FunctionComponent<NumberCounterProps> = ({
  label,
  labelColor,
  text,
  unit,
  placeholder,
  keyboardType,
  canDecrease,
  canIncrease,
  locked,
  hasError,
  onChangeText,
  onStep,
  onFocus,
  onBlur,
}) => {
  const { t } = useTranslation();
  const theme = useAppTheme();
  const styles = useStyles();

  return (
    <View style={styles.widgetBlock}>
      <RjsfDisplayLabel label={label} color={labelColor} style={styles.label} />
      <View style={styles.row}>
        <StepButton
          icon="minus"
          label={t('common:rjsf.counter.decrease')}
          disabled={locked || !canDecrease}
          onPress={() => onStep(-1)}
        />
        <View style={[styles.valueBox, { borderColor: hasError ? theme.colors.error : theme.colors.outline }]}>
          <TextInput
            value={text}
            placeholder={placeholder || '0'}
            placeholderTextColor={theme.colors.onSurfaceDisabled}
            editable={!locked}
            keyboardType={keyboardType}
            onChangeText={onChangeText}
            onFocus={onFocus}
            onBlur={onBlur}
            accessibilityLabel={label}
            style={styles.input}
          />
          {unit ? (
            <Text variant="titleMedium" style={styles.unit}>
              {unit}
            </Text>
          ) : null}
        </View>
        <StepButton
          icon="plus"
          label={t('common:rjsf.counter.increase')}
          disabled={locked || !canIncrease}
          onPress={() => onStep(1)}
        />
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
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: theme.spacing(1.5),
    },
    stepButton: {
      width: STEP_BUTTON_SIZE,
      height: STEP_BUTTON_SIZE,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.colors.secondaryContainer,
    },
    stepButtonDisabled: {
      backgroundColor: theme.colors.surfaceDisabled,
    },
    valueBox: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: STEP_BUTTON_SIZE,
      borderRadius: 14,
      borderWidth: 1,
      paddingHorizontal: theme.spacing(1),
    },
    input: {
      minWidth: 48,
      flexShrink: 1,
      paddingVertical: 0,
      fontSize: 26,
      fontWeight: '700',
      textAlign: 'center',
      color: theme.colors.onSurface,
    },
    unit: {
      marginLeft: theme.spacing(0.5),
      color: theme.colors.onSurfaceVariant,
    },
  });
