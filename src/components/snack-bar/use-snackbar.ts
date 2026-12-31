import { useContext } from 'react';
import { SnackbarContext } from './snackbar-provider';

export const useSnackbar = () => useContext(SnackbarContext);
