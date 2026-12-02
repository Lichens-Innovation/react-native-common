import {
  getRjsfDisplayLabel,
  getRjsfDisplayOption,
  getRjsfLabelColor,
  hasRjsfErrors,
  mapEnumOptions,
  RJSF_MAX_BUTTON_OPTIONS,
  toStringOrUndefined,
} from '@lichens-innovation/ts-common/rjsf';
import type { WidgetProps } from '@rjsf/utils';
import { useCallback, useMemo, type FunctionComponent } from 'react';
import { StyleSheet, View } from 'react-native';
import { DropDownSelector } from '../../../components/drop-down-selector/drop-down-selector';
import { useAppTheme } from '../../../theme';
import { ChoiceButtons } from './choice-buttons';
import { ChoiceChips } from './choice-chips';

const SELECT_DISPLAYS = ['buttons', 'chips'] as const;

export const SelectWidget: FunctionComponent<WidgetProps> = ({
  id,
  value,
  disabled,
  readonly,
  placeholder,
  onChange,
  onBlur,
  label,
  hideLabel,
  required,
  rawErrors,
  options,
}) => {
  const styles = useStyles();
  const hasError = hasRjsfErrors(rawErrors);
  const displayLabel = getRjsfDisplayLabel({ label, required, hideLabel });
  const labelColor = getRjsfLabelColor(options);
  const selectOptions = useMemo(() => mapEnumOptions(options), [options]);
  const strValue = toStringOrUndefined(value);
  const isLocked = Boolean(disabled || readonly);

  const handleChange = useCallback(
    (code: string) => {
      onChange(code);
      onBlur(id, code);
    },
    [onChange, onBlur, id]
  );

  // Buttons and chips: tapping the selected option again clears the answer.
  const handleToggle = (code: string) => {
    const next = code === strValue ? undefined : code;
    onChange(next);
    onBlur(id, next);
  };

  const display = getRjsfDisplayOption({ options, allowed: SELECT_DISPLAYS });
  // An empty option ({ const: "" }, the "no answer yet" templates start with) draws no button or chip:
  // tapping the selected one again is how the answer is cleared.
  const choiceOptions = selectOptions.filter((opt) => opt.value !== '');

  if (display === 'buttons' && choiceOptions.length <= RJSF_MAX_BUTTON_OPTIONS) {
    return (
      <ChoiceButtons
        label={displayLabel}
        labelColor={labelColor}
        options={choiceOptions}
        value={strValue}
        disabled={isLocked}
        hasError={hasError}
        onSelect={handleToggle}
      />
    );
  }

  if (display === 'chips') {
    return (
      <ChoiceChips
        label={displayLabel}
        labelColor={labelColor}
        options={choiceOptions}
        selected={strValue === undefined ? [] : [strValue]}
        single
        disabled={isLocked}
        hasError={hasError}
        onToggle={handleToggle}
      />
    );
  }

  return (
    <View style={styles.widgetBlock}>
      <DropDownSelector
        label={displayLabel}
        value={strValue}
        onChange={handleChange}
        options={selectOptions}
        placeholder={placeholder}
        disabled={isLocked}
        isError={hasError}
        labelColor={labelColor}
      />
    </View>
  );
};

const useStyles = () => {
  const theme = useAppTheme();
  return useMemo(
    () =>
      StyleSheet.create({
        widgetBlock: {
          marginVertical: theme.spacing(0.5),
        },
      }),
    [theme]
  );
};
