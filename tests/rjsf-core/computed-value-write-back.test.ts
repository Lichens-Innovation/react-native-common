import { renderHook } from '@testing-library/react-native';
import { useComputedValueWriteBack } from '../../src/components/rjsf/fields/use-computed-value-write-back';

const FIELD_PATH = ['total'];

interface Pass {
  computed: number | null;
  formData: unknown;
}

const runPasses = async (first: Pass, second: Pass) => {
  const onChange = jest.fn();
  const { rerender } = await renderHook(
    (pass: Pass) => useComputedValueWriteBack({ ...pass, onChange, fieldPath: FIELD_PATH, baseId: 'root_total' }),
    { initialProps: first }
  );
  const firstPassCalls = onChange.mock.calls.map(([value]: unknown[]) => value);
  onChange.mockClear();
  await rerender(second);
  return { firstPassCalls, secondPassCalls: onChange.mock.calls.map(([value]: unknown[]) => value) };
};

describe('computed-value-write-back', () => {
  describe('useComputedValueWriteBack', () => {
    it.each`
      scenario                                  | first                                   | second                                     | firstWrites | secondWrites
      ${'seeds an absent value'}                | ${{ computed: 5, formData: undefined }} | ${{ computed: 5, formData: 5 }}            | ${[5]}      | ${[]}
      ${'seeds zero'}                           | ${{ computed: 0, formData: undefined }} | ${{ computed: 0, formData: 0 }}            | ${[0]}      | ${[]}
      ${'keeps a stored value on mount'}        | ${{ computed: 5, formData: 4 }}         | ${{ computed: 6, formData: 4 }}            | ${[]}       | ${[6]}
      ${'writes a result that becomes zero'}    | ${{ computed: 5, formData: 5 }}         | ${{ computed: 0, formData: 5 }}            | ${[]}       | ${[0]}
      ${'clears when the result disappears'}    | ${{ computed: 5, formData: 5 }}         | ${{ computed: null, formData: 5 }}         | ${[]}       | ${[undefined]}
      ${'does not clear on mount'}              | ${{ computed: null, formData: 5 }}      | ${{ computed: null, formData: 5 }}         | ${[]}       | ${[]}
      ${'does not clear what is already empty'} | ${{ computed: 5, formData: 5 }}         | ${{ computed: null, formData: undefined }} | ${[]}       | ${[]}
    `('$scenario', async ({ first, second, firstWrites, secondWrites }) => {
      // act
      const { firstPassCalls, secondPassCalls } = await runPasses(first, second);

      // assert
      expect(firstPassCalls).toEqual(firstWrites);
      expect(secondPassCalls).toEqual(secondWrites);
    });
  });
});
