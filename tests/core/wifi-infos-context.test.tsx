import { renderHook } from '@testing-library/react-native';
import type { PropsWithChildren } from 'react';
import { useWifiInfosContext, WifiInfosContext, type WifiInfosContextType } from '@lib';

const VALUE = { wifiInfo: undefined, isLoadingWiFiInfos: true } as unknown as WifiInfosContextType;

const Wrapper = ({ children }: PropsWithChildren) => (
  <WifiInfosContext.Provider value={VALUE}>{children}</WifiInfosContext.Provider>
);

describe('wifi-infos-context', () => {
  describe('useWifiInfosContext', () => {
    it('returns the provided value', async () => {
      // act
      const { result } = await renderHook(() => useWifiInfosContext(), { wrapper: Wrapper });

      // assert
      expect(result.current).toBe(VALUE);
    });

    it('throws outside a provider', async () => {
      // arrange
      const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

      // act
      const rendering = (async () => renderHook(() => useWifiInfosContext()))();

      // assert
      await expect(rendering).rejects.toThrow('useWifiInfosContext must be used within a WifiInfosProvider');
      errorSpy.mockRestore();
    });
  });
});
