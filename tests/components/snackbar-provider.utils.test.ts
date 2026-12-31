import { registerGlobalSnackbar, showSnackbarGlobal } from '../../src/components/snack-bar/snackbar-provider.utils';
import { SnackbarDurationsMs } from '../../src/components/snack-bar/snackbar.constants';

describe('snackbar-provider.utils', () => {
  describe('global snackbar', () => {
    let warnSpy: jest.SpyInstance;

    beforeEach(() => {
      warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('should warn and drop the message when nothing is registered', () => {
      // act
      showSnackbarGlobal('too early');

      // assert
      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('before SnackbarProvider mounted'), 'too early');
    });

    it.each`
      duration     | expected
      ${undefined} | ${SnackbarDurationsMs.SHORT}
      ${1234}      | ${1234}
    `('should forward duration=$duration as $expected', ({ duration, expected }) => {
      // arrange
      const show = jest.fn();
      const unregister = registerGlobalSnackbar(show);

      // act
      showSnackbarGlobal('hello', duration);
      unregister();

      // assert
      expect(show).toHaveBeenCalledWith('hello', expected);
    });

    it('should keep the latest handler when an older one unregisters', () => {
      // arrange
      const older = jest.fn();
      const latest = jest.fn();
      const unregisterOlder = registerGlobalSnackbar(older);
      const unregisterLatest = registerGlobalSnackbar(latest);

      // act
      unregisterOlder();
      showSnackbarGlobal('hello');
      unregisterLatest();

      // assert
      expect(older).not.toHaveBeenCalled();
      expect(latest).toHaveBeenCalledTimes(1);
    });

    it('should drop messages again after the handler unregisters', () => {
      // arrange
      const show = jest.fn();
      const unregister = registerGlobalSnackbar(show);

      // act
      unregister();
      showSnackbarGlobal('too late');

      // assert
      expect(show).not.toHaveBeenCalled();
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });
  });
});
