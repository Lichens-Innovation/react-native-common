import {
  applyFilenameTemplate,
  AUDIO_EXTENSIONS,
  buildAdditionalContextData,
  dateToISOLikeButLocal,
  getDirectoryOnly,
  getFileExtensionOnly,
  getFilenameOnly,
  getFilenameWithoutExtension,
  getMediaTypeFromUri,
  hasExtension,
  hasFileSeparator,
  IMAGE_EXTENSIONS,
  isValidIpAddressV4,
  VIDEO_EXTENSIONS,
} from '@lib';

const ISO_LIKE_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

describe('ts-common-parity', () => {
  // Pins the observable behavior of helpers that have a twin in ts-common, so swapping one for the other cannot go unnoticed. habit-hooks-disable non-essential-comment
  describe('helpers shared with ts-common', () => {
    it('filename helpers accept a missing uri', () => {
      expect([getFilenameOnly(), getFilenameWithoutExtension(), getFileExtensionOnly(), getDirectoryOnly()]).toEqual([
        '',
        '',
        '',
        '',
      ]);
      expect(getFilenameOnly(undefined)).toBe('');
      expect(hasExtension()).toBe(false);
      expect(hasFileSeparator()).toBe(false);
    });

    it.each`
      uri                        | name             | stem         | extension   | directory
      ${'.hidden'}               | ${'.hidden'}     | ${''}        | ${'hidden'} | ${''}
      ${'/p/'}                   | ${''}            | ${''}        | ${''}       | ${'/p'}
      ${'/p.d/a'}                | ${'a'}           | ${'a'}       | ${''}       | ${'/p.d'}
      ${'file:///x/my file.JPG'} | ${'my file.JPG'} | ${'my file'} | ${'jpg'}    | ${'file:///x'}
      ${'a..b'}                  | ${'a..b'}        | ${'a.'}      | ${'b'}      | ${''}
    `('splits "$uri"', ({ uri, name, stem, extension, directory }) => {
      expect(getFilenameOnly(uri)).toBe(name);
      expect(getFilenameWithoutExtension(uri)).toBe(stem);
      expect(getFileExtensionOnly(uri)).toBe(extension);
      expect(getDirectoryOnly(uri)).toBe(directory);
    });

    it.each`
      uri                           | expected
      ${'.jpg'}                     | ${'image'}
      ${'/p/.mp4'}                  | ${'video'}
      ${'dir.jpg/file'}             | ${undefined}
      ${'https://h/a.png#b?c.mp4'}  | ${'image'}
      ${'https://h/a.jpg?f=/b.mp4'} | ${'image'}
      ${'content://media/12'}       | ${undefined}
    `('finds media type $expected for "$uri"', ({ uri, expected }) => {
      expect(getMediaTypeFromUri(uri)).toBe(expected);
    });

    it('knows the same media extensions', () => {
      expect([...IMAGE_EXTENSIONS].sort().join(' ')).toBe('avif bmp gif heic heif jpeg jpg png svg tif tiff webp');
      expect([...VIDEO_EXTENSIONS].sort().join(' ')).toBe('3gp avi flv m4v mkv mov mp4 mpeg mpg webm wmv');
      expect([...AUDIO_EXTENSIONS].sort().join(' ')).toBe('aac flac m4a mp3 ogg opus wav');
    });

    it.each`
      date                                  | expected
      ${new Date(2026, 0, 5, 3, 4, 5, 999)} | ${'2026-01-05T03:04:05'}
      ${new Date(2026, 6, 15, 23, 59, 59)}  | ${'2026-07-15T23:59:59'}
      ${new Date(1999, 11, 31, 0, 0, 0)}    | ${'1999-12-31T00:00:00'}
    `('formats the local time as $expected', ({ date, expected }) => {
      expect(dateToISOLikeButLocal(date)).toBe(expected);
    });

    it('refuses to format an invalid date', () => {
      expect(() => dateToISOLikeButLocal(new Date(Number.NaN))).toThrow(RangeError);
    });

    it.each`
      ip                   | expected
      ${'0.0.0.0'}         | ${true}
      ${'255.255.255.255'} | ${true}
      ${'10.0.0.1'}        | ${true}
      ${'192.168.01.1'}    | ${false}
      ${'192.168.1.1 '}    | ${false}
      ${'1.2.3.4.5'}       | ${false}
      ${'::1'}             | ${false}
      ${'a.b.c.d'}         | ${false}
    `('isValidIpAddressV4("$ip") is $expected', ({ ip, expected }) => {
      expect(isValidIpAddressV4(ip)).toBe(expected);
    });

    it('templates default to the current time and tolerate a missing filename', () => {
      // act
      const { isoString, uuid } = buildAdditionalContextData();
      const name = applyFilenameTemplate({ pattern: 'x-{{filename}}' });

      // assert
      expect(isoString).not.toMatch(ISO_LIKE_PATTERN);
      expect(isoString).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}_\d{2}_\d{2}_\d{3}Z$/);
      expect(uuid).toBeTruthy();
      expect(name).toBe('x-');
      expect(applyFilenameTemplate({ filename: 'a.txt' })).toBe('a.txt');
    });
  });
});
