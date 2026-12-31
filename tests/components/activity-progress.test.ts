import { computeActivityProgress } from '@lib';

describe('activity-progress', () => {
  describe('computeActivityProgress', () => {
    it('is empty without progress', () => {
      expect(computeActivityProgress()).toEqual({ percentage: 0, stats: '' });
    });

    it.each`
      progress                                                | percentage | stats
      ${{ loaded: 0, total: 999 }}                            | ${0}       | ${'0 B / 999 B'}
      ${{ loaded: 333, total: 999 }}                          | ${33.33}   | ${'333 B / 999 B'}
      ${{ loaded: 500 }}                                      | ${0}       | ${'500 B / '}
      ${{ loaded: 500, total: 0 }}                            | ${0}       | ${'500 B / '}
      ${{ loaded: 1, total: 3, isBytes: false }}              | ${33.33}   | ${'1 / 3'}
      ${{ loaded: 1, total: 3, isBytes: false, decimals: 0 }} | ${33}      | ${'1 / 3'}
      ${{ loaded: 7, isBytes: false }}                        | ${0}       | ${'7'}
    `('computes $percentage % and "$stats" for $progress', ({ progress, percentage, stats }) => {
      expect(computeActivityProgress(progress)).toEqual({ percentage, stats });
    });

    it.each`
      bytes        | label
      ${1000}      | ${'1000 B'}
      ${1500}      | ${'1.46 KB'}
      ${2_456_789} | ${'2.34 MB'}
    `('shows $bytes bytes as $label', ({ bytes, label }) => {
      expect(computeActivityProgress({ loaded: bytes, total: bytes }).stats).toBe(`${label} / ${label}`);
    });
  });
});
