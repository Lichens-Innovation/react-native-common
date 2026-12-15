import { useToggle } from '@uidotdev/usehooks';
import { useCallback, useEffect, useRef } from 'react';

export const useTimeoutToggle = (timeoutMs: number) => {
  const [isLoading, toggleLoading] = useToggle(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onStartLoading = useCallback(() => {
    clearTimeout(timeoutRef.current ?? undefined);

    toggleLoading(true);

    timeoutRef.current = setTimeout(() => {
      toggleLoading(false);
      timeoutRef.current = null;
    }, timeoutMs);
  }, [timeoutMs, toggleLoading]);

  useEffect(() => {
    const onUnmount = () => clearTimeout(timeoutRef.current ?? undefined);
    return onUnmount;
  }, []);

  return [isLoading, onStartLoading] as const;
};
