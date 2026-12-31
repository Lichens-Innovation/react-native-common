import { isNullish } from '@lichens-innovation/ts-common';
import { useContext } from 'react';
import { WifiInfosContext, type WifiInfosContextType } from './wifi-infos-context';

export const useWifiInfosContext = (): WifiInfosContextType => {
  const context = useContext(WifiInfosContext);

  if (isNullish(context)) {
    throw new Error('useWifiInfosContext must be used within a WifiInfosProvider');
  }

  return context;
};
