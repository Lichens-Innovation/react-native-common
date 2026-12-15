import { SnackbarDurationsMs } from './snackbar.constants';

type ShowSnackbar = (msg: string, duration?: number) => void;

/* habit-hooks-disable non-essential-comment
 * Module-scoped handle so non-React callers can show a snackbar without holding a hook reference.
 * The SnackbarProvider registers itself on mount; calls before mount are dropped (and warned about).
 */
let globalShowSnackbar: ShowSnackbar | null = null;

export const registerGlobalSnackbar = (showSnackbar: ShowSnackbar) => {
  globalShowSnackbar = showSnackbar;

  return () => {
    if (globalShowSnackbar === showSnackbar) globalShowSnackbar = null;
  };
};

export const showSnackbarGlobal = (msg: string, duration: number = SnackbarDurationsMs.SHORT): void => {
  if (!globalShowSnackbar) {
    // eslint-disable-next-line no-console
    console.warn('[Snackbar] showSnackbarGlobal called before SnackbarProvider mounted; dropping:', msg);
    return;
  }
  globalShowSnackbar(msg, duration);
};
