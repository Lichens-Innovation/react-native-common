import { isBlank } from '@lichens-innovation/ts-common';
import type { WidgetProps } from '@rjsf/utils';

const PLACEHOLDER_FALLBACK = '...';

export const resolvePlaceholder = ({ options, placeholder }: Pick<WidgetProps, 'options' | 'placeholder'>): string => {
  const candidates: unknown[] = [options?.placeholder, options?.['ui:placeholder'], placeholder];
  const placeholderFound = candidates.find(
    (candidate): candidate is string => typeof candidate === 'string' && !isBlank(candidate)
  );
  return placeholderFound ?? PLACEHOLDER_FALLBACK;
};
