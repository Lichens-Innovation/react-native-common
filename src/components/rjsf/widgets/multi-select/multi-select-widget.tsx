import { mapEnumOptions } from '@lichens-innovation/ts-common/rjsf';
import type { WidgetProps } from '@rjsf/utils';
import { useMemo, type FunctionComponent } from 'react';
import { View } from 'react-native';
import { DropDownMultiSelector } from '../../../drop-down-selector/drop-down-multi-selector';
import { resolvePlaceholder } from './multi-select-widget.utils';
import { useDropDownWidgetProps } from '../shared/use-drop-down-widget-props';

export const MultiSelectWidget: FunctionComponent<WidgetProps> = (props) => {
  const { value, options } = props;
  const { blockStyle, dropDownProps } = useDropDownWidgetProps(props);
  const selectOptions = useMemo(() => mapEnumOptions(options), [options]);
  const selectedCodes = useMemo(() => (Array.isArray(value) ? value.map(String) : []), [value]);

  return (
    <View style={blockStyle}>
      <DropDownMultiSelector
        {...dropDownProps}
        value={selectedCodes}
        options={selectOptions}
        placeholder={resolvePlaceholder(props)}
      />
    </View>
  );
};
