import { parse } from 'react-native-svg';
import { inlineStyles } from 'react-native-svg/css';

interface SvgNode {
  tag: string;
  style?: Record<string, string>;
  // eslint-disable-next-line coding-guide/prefer-props-with-children -- SVG tree node shape, not React component props
  children?: (SvgNode | string)[];
}

const SVG = `<svg viewBox="0 0 10 10"><style>
  .a { fill: red }
  g > rect.b { fill: blue }
  #c { stroke: green }
  g circle + rect { stroke-width: 3 }
  path, ellipse { stroke: pink }
  path ~ g ellipse { fill: tan }
  [id^="e"] { opacity: 0.2 }
</style><path class="a"/><g><circle/><rect class="b"/><rect id="c"/><ellipse id="e1"/></g></svg>`;

const collectStyles = (node: SvgNode | string): [string, object | undefined][] => {
  if (typeof node === 'string') return [];
  return [[node.tag, node.style], ...(node.children ?? []).flatMap(collectStyles)];
};

describe('svg-css-selectors', () => {
  // react-native-svg resolves these selectors through css-select and css-what, which package.json can override. habit-hooks-disable non-essential-comment
  describe('react-native-svg CSS selectors', () => {
    it('applies class, child, id, sibling, list and attribute selectors', () => {
      // arrange
      const styles: [string, object | undefined][] = [];
      const inlineThenCollect = (document: unknown) => {
        const result = (inlineStyles as (input: unknown) => unknown)(document);
        styles.push(...collectStyles(document as SvgNode));
        return result;
      };

      // act
      parse(SVG, inlineThenCollect as never);

      // assert
      expect(styles).toEqual([
        ['svg', undefined],
        ['style', undefined],
        ['path', { fill: 'red', stroke: 'pink' }],
        ['g', undefined],
        ['circle', undefined],
        ['rect', { fill: 'blue', strokeWidth: '3' }],
        ['rect', { stroke: 'green' }],
        ['ellipse', { fill: 'tan', stroke: 'pink', opacity: '0.2' }],
      ]);
    });
  });
});
