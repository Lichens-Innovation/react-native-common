import { resolvePlaceholder } from '../../src/components/rjsf/widgets/multi-select/multi-select-widget.utils';

describe('multi-select-widget.utils', () => {
  describe('resolvePlaceholder', () => {
    it.each`
      scenario                             | options                                        | placeholder  | expected
      ${'options.placeholder first'}       | ${{ placeholder: 'a', 'ui:placeholder': 'b' }} | ${'c'}       | ${'a'}
      ${'ui:placeholder when blank'}       | ${{ placeholder: ' ', 'ui:placeholder': 'b' }} | ${'c'}       | ${'b'}
      ${'the prop when options are empty'} | ${{}}                                          | ${'c'}       | ${'c'}
      ${'the prop over a non-string'}      | ${{ placeholder: 42 }}                         | ${'c'}       | ${'c'}
      ${'the fallback when all are blank'} | ${{}}                                          | ${''}        | ${'...'}
      ${'the fallback without options'}    | ${undefined}                                   | ${undefined} | ${'...'}
    `('should use $scenario', ({ options, placeholder, expected }) => {
      // act
      const result = resolvePlaceholder({ options, placeholder });

      // assert
      expect(result).toBe(expected);
    });
  });
});
