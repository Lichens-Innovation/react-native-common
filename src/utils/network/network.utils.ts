import { isBlank, isValidIpv4 } from '@lichens-innovation/ts-common';
import { addEventListener, NetInfoState, NetInfoSubscription } from '@react-native-community/netinfo';
import { AxiosError, isAxiosError } from 'axios';

import { logger } from '../../logger/logger';

const extractInfoFromNetInfoState = (netInfoState: NetInfoState) => {
  const { isConnected, type } = netInfoState;
  const details = netInfoState.details ?? {};
  const ipAddress = 'ipAddress' in details ? details.ipAddress : '';
  const ipLabel = ipAddress ? `ip: ${ipAddress}` : '';

  return { isConnected, type, ipLabel };
};

export const startNetworkStateLogging = (): NetInfoSubscription => {
  return addEventListener((netInfoState: NetInfoState) => {
    const { isConnected, type, ipLabel } = extractInfoFromNetInfoState(netInfoState);

    if (isConnected) {
      logger.info(`[startNetworkStateLogging] connected: ${type} ${ipLabel}`);
    } else {
      logger.warn(`[startNetworkStateLogging] disconnected`);
    }
  });
};

export const isAxiosNetworkError = (error: unknown): boolean => {
  if (!isAxiosError(error)) {
    return false;
  }

  const code = error.code ?? '';
  if (isBlank(code)) {
    return false;
  }

  return AxiosError.ERR_NETWORK === code;
};

/** habit-hooks-disable non-essential-comment
 * @deprecated Import `isValidIpv4` from `@lichens-innovation/ts-common` instead.
 */
export const isValidIpAddressV4 = isValidIpv4;
