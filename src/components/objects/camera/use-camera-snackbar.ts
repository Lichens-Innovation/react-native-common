import { RestartableTimeout } from '@lichens-innovation/ts-common';
import { useCallback, useEffect, useState } from 'react';
import { Animated } from 'react-native';

const SNACKBAR_FADE_IN_MS = 200;
const SNACKBAR_FADE_OUT_MS = 300;
const SNACKBAR_VISIBLE_MS = 3000;

const fadeSnackbar = (anim: Animated.Value, toValue: number, duration: number) =>
  Animated.timing(anim, { toValue, duration, useNativeDriver: true });

interface CameraSnackbar {
  message: string | null;
  anim: Animated.Value;
  show: (message: string) => void;
}

export const useCameraSnackbar = (): CameraSnackbar => {
  const [message, setMessage] = useState<string | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const [hideTimeout] = useState(() => new RestartableTimeout());

  const show = useCallback(
    (next: string) => {
      hideTimeout.clear();
      setMessage(next);
      anim.stopAnimation();
      fadeSnackbar(anim, 1, SNACKBAR_FADE_IN_MS).start(() => {
        const hide = () => fadeSnackbar(anim, 0, SNACKBAR_FADE_OUT_MS).start(() => setMessage(null));
        hideTimeout.start({ callback: hide, delayMs: SNACKBAR_VISIBLE_MS });
      });
    },
    [anim, hideTimeout]
  );

  useEffect(() => {
    const onUnmount = () => hideTimeout.clear();
    return onUnmount;
  }, [hideTimeout]);

  return { message, anim, show };
};
