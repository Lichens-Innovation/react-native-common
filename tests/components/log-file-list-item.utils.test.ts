import type { FileInfo } from '../../src/services/files/native-file-system.types';
import { describeLogFile } from '../../src/components/event-logs/log-file-list-item.utils';

const MODIFIED_AT = new Date(2024, 2, 15, 14, 30, 45);

describe('log-file-list-item.utils', () => {
  describe('describeLogFile', () => {
    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(new Date(2025, 0, 2, 3, 4, 5));
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it.each`
      scenario                         | file                                                            | expected
      ${'date and size'}               | ${{ modificationTime: MODIFIED_AT.getTime(), size: 2000 }}      | ${'2024-03-15 14:30:45 [ 1.95 KB ]'}
      ${'zero for an undefined size'}  | ${{ modificationTime: MODIFIED_AT.getTime(), size: undefined }} | ${'2024-03-15 14:30:45 [ 0 B ]'}
      ${'now and no size when absent'} | ${{}}                                                           | ${'2025-01-02 03:04:05 [  ]'}
    `('should describe $scenario', ({ file, expected }) => {
      // act
      const result = describeLogFile(file as FileInfo);

      // assert
      expect(result).toBe(expected);
    });
  });
});
