import { JSX, PropsWithChildren, createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Snackbar } from 'react-native-paper';
import { registerGlobalSnackbar } from './snackbar-provider.utils';
import { SnackbarDurationsMs } from './snackbar.constants';

const DEFAULT_DURATION = SnackbarDurationsMs.SHORT;

export const SnackbarContext = createContext({
  showSnackbarMessage: (_msg: string, _duration = DEFAULT_DURATION) => {},
});

export const useSnackbar = () => useContext(SnackbarContext);

export const SnackbarProvider = ({ children }: PropsWithChildren): JSX.Element => {
  const [message, setMessage] = useState('');
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const [isVisible, setVisibility] = useState(false);

  const showSnackbarMessage = useCallback(
    (msg: string, durationMs = DEFAULT_DURATION) => {
      setVisibility(false); // close the current snackbar (if any)

      requestIdleCallback(() => {
        setMessage(msg);
        setDuration(durationMs);
        setVisibility(true);
      });
    },
    [setVisibility]
  );

  useEffect(() => registerGlobalSnackbar(showSnackbarMessage), [showSnackbarMessage]);

  useEffect(() => {
    if (!isVisible) return;

    const timeoutId = setTimeout(() => setVisibility(false), duration);
    return () => clearTimeout(timeoutId);
  }, [isVisible, duration, setVisibility]);

  return (
    <SnackbarContext.Provider value={{ showSnackbarMessage }}>
      {children}

      <Snackbar visible={isVisible} onDismiss={() => setVisibility(false)} duration={Snackbar.DURATION_LONG}>
        {message}
      </Snackbar>
    </SnackbarContext.Provider>
  );
};
