import type { WidgetProps } from '@rjsf/utils';
import { render, screen, type RenderResult } from '@testing-library/react-native';
import type { ComponentType, ReactElement } from 'react';
import { View } from 'react-native';
import { TestProviders } from './test-providers';

const WIDGET_HOST_LABEL = 'widget-host';

const ANY_TEXT = /.*/u;

export const getWidgetHost = () => screen.getByLabelText(WIDGET_HOST_LABEL);

// every text widget renders a single native input, whatever its value habit-hooks-disable non-essential-comment
export const getTextInput = () => screen.getByDisplayValue(ANY_TEXT);

export const renderWithProviders = (ui: ReactElement): Promise<RenderResult> =>
  render(<View accessibilityLabel={WIDGET_HOST_LABEL}>{ui}</View>, { wrapper: TestProviders });

interface WidgetTestProps extends WidgetProps {
  onChange: jest.Mock;
  onBlur: jest.Mock;
  onFocus: jest.Mock;
}

interface WidgetRenderResult extends RenderResult {
  props: WidgetTestProps;
  rerenderWidget: (next: Partial<WidgetProps>) => ReturnType<RenderResult['rerender']>;
}

const makeWidgetProps = (overrides: Partial<WidgetProps> = {}): WidgetTestProps =>
  ({
    id: 'root_field',
    name: 'field',
    label: 'My label',
    value: undefined,
    required: false,
    disabled: false,
    readonly: false,
    autofocus: false,
    hideLabel: false,
    placeholder: '',
    rawErrors: [],
    options: {},
    schema: { type: 'string' },
    uiSchema: {},
    formContext: {},
    registry: {} as WidgetProps['registry'],
    onChange: jest.fn(),
    onBlur: jest.fn(),
    onFocus: jest.fn(),
    ...overrides,
  }) as WidgetTestProps;

export const renderWidget = async (
  Widget: ComponentType<WidgetProps>,
  overrides: Partial<WidgetProps> = {}
): Promise<WidgetRenderResult> => {
  const props = makeWidgetProps(overrides);
  const widgetProps: WidgetProps = props;
  const result = await renderWithProviders(<Widget {...widgetProps} />);
  const rerenderWidget = (next: Partial<WidgetProps>) => {
    const nextProps: WidgetProps = { ...widgetProps, ...next };
    return result.rerender(
      <View accessibilityLabel={WIDGET_HOST_LABEL}>
        <Widget {...nextProps} />
      </View>
    );
  };
  return { ...result, props, rerenderWidget };
};

// paper icons warn on every render (no icon library installed under Jest) habit-hooks-disable non-essential-comment
beforeEach(() => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});
