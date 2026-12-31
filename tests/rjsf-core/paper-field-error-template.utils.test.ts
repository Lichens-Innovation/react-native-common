import { toKeyedMessages } from '../../src/components/rjsf/templates/paper-field-error-template.utils';

describe('paper-field-error-template.utils', () => {
  describe('toKeyedMessages', () => {
    it('should keep order and give repeated messages unique keys', () => {
      // act
      const result = toKeyedMessages(['required', 'too short', 'required']);

      // assert
      expect(result).toEqual([
        { key: 'required#0', message: 'required' },
        { key: 'too short#0', message: 'too short' },
        { key: 'required#1', message: 'required' },
      ]);
    });

    it('should return an empty list when there are no messages', () => {
      // act
      const result = toKeyedMessages([]);

      // assert
      expect(result).toEqual([]);
    });
  });
});
