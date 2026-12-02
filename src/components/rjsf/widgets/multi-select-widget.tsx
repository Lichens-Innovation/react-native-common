import {
  getRjsfDisplayLabel,
  getRjsfDisplayOption,
  getRjsfLabelColor,
  hasRjsfErrors,
  mapEnumOptions,
} from '@lichens-innovation/ts-common/rjsf';
import type { WidgetProps } from '@rjsf/utils';
import { useCallback, useMemo, type FunctionComponent } from 'react';
import { StyleSheet, View } from 'react-native';
import { DropDownMultiSelector } from '../../../components/drop-down-selector/drop-down-multi-selector';
import { useAppTheme } from '../../../theme';
import { ChoiceChips } from './choice-chips';

const MULTI_SELECT_DISPLAYS = ['chips'] as const;

export const MultiSelectWidget: FunctionComponent<WidgetProps> = ({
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
  schema,
}) => {
  const styles = useStyles();
  const hasError = hasRjsfErrors(rawErrors);
  const displayLabel = getRjsfDisplayLabel({ label, required, hideLabel });
  const labelColor = getRjsfLabelColor(options);
  const selectOptions = useMemo(() => mapEnumOptions(options), [options]);

  // Ensure value is always an array of strings (or empty array)
  const arrValue = useMemo(() => (Array.isArray(value) ? value.map(String) : []), [value]);

  // Prefer options.placeholder, then options["ui:placeholder"], then schema placeholder, then fallback
  const effectivePlaceholder = (options && (options.placeholder || options['ui:placeholder'])) || placeholder || '...';

  const handleChange = useCallback(
    (codes: string[]) => {
      onChange(codes);
      onBlur(id, codes);
    },
    [onChange, onBlur, id]
  );

  if (getRjsfDisplayOption({ options, allowed: MULTI_SELECT_DISPLAYS })) {
    const maxItems = typeof schema?.maxItems === 'number' ? schema.maxItems : Infinity;
    const isFull = arrValue.length >= maxItems;

    const handleToggle = (code: string) => {
      const isOn = arrValue.includes(code);
      if (!isOn && isFull) return;
      handleChange(isOn ? arrValue.filter((v) => v !== code) : Array.from(new Set([...arrValue, code])));
    };

    return (
      <ChoiceChips
        label={displayLabel}
        labelColor={labelColor}
        options={selectOptions}
        selected={arrValue}
        single={false}
        disabled={Boolean(disabled || readonly)}
        isBlocked={() => isFull}
        hasError={hasError}
        onToggle={handleToggle}
      />
    );
  }

  return (
    <View style={styles.widgetBlock}>
      <DropDownMultiSelector
        label={displayLabel}
        value={arrValue}
        onChange={handleChange}
        options={selectOptions}
        placeholder={effectivePlaceholder}
        disabled={disabled || readonly}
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
