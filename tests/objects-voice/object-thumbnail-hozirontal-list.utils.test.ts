import { keyExtractor } from '../../src/components/objects/object-thumbnail-hozirontal-list.utils';

describe('object-thumbnail-hozirontal-list.utils', () => {
  describe('keyExtractor', () => {
    it('should give distinct keys to the same uri at different positions', () => {
      // act
      const keys = ['file:///a.jpg', 'file:///a.jpg'].map(keyExtractor);

      // assert
      expect(keys).toEqual(['file:///a.jpg-0', 'file:///a.jpg-1']);
    });
  });
});
