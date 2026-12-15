import {
  computeFormula,
  formatUsedVarValue,
  getRegistrySources,
  parseComputedFieldOptions,
  type UsedVar,
} from '../../src/components/rjsf/fields/computed-field.utils';

const usedVar = (overrides: Partial<UsedVar>): UsedVar => ({
  name: 'a',
  title: null,
  value: null,
  status: 'ok',
  ...overrides,
});

const compute = (rootData?: Record<string, unknown>, rootSchema?: object) =>
  computeFormula({
    formula: '{a}',
    precision: 2,
    rootData,
    rootSchema,
    live: new Map(),
    idPrefix: 'root',
    idSeparator: '_',
  });

describe('computed-field utils', () => {
  it('falls back to defaults without a uiSchema or registry', () => {
    expect(parseComputedFieldOptions()).toEqual({ formula: '', precision: 2, unit: undefined, showInfoButton: true });
    expect(getRegistrySources()).toEqual({ rootSchema: undefined, idPrefix: 'root', idSeparator: '_' });
  });

  it.each`
    type        | value                    | status        | computed
    ${'number'} | ${1.234}                 | ${'ok'}       | ${1.23}
    ${'number'} | ${null}                  | ${'missing'}  | ${null}
    ${'object'} | ${undefined}             | ${'missing'}  | ${null}
    ${'object'} | ${null}                  | ${'missing'}  | ${null}
    ${'object'} | ${{ data: 4 }}           | ${'ok'}       | ${4}
    ${'object'} | ${{ feature_uuid: 'x' }} | ${'missing'}  | ${null}
    ${'object'} | ${{ other: 1 }}          | ${'rejected'} | ${null}
    ${'object'} | ${[1]}                   | ${'rejected'} | ${null}
    ${'string'} | ${null}                  | ${'rejected'} | ${null}
  `('a $type field holding $value is $status', ({ type, value, status, computed }) => {
    // act
    const result = compute({ a: value }, { properties: { a: { type } } });

    // assert
    expect(result.usedVars[0]?.status).toBe(status);
    expect(result.computed).toBe(computed);
    expect(result.displayText).toBe(computed === null ? '—' : String(computed));
  });

  it('rejects a variable missing from the schema, or without any schema or data', () => {
    expect(compute({ a: 1 }, { properties: {} }).usedVars[0]?.status).toBe('rejected');
    expect(compute().usedVars[0]?.status).toBe('rejected');
  });

  it('keeps a zero result', () => {
    expect(compute({ a: 0 }, { properties: { a: { type: 'number' } } })).toMatchObject({
      computed: 0,
      displayText: '0',
    });
  });

  it.each`
    status        | value   | expected
    ${'rejected'} | ${null} | ${'not a number field'}
    ${'missing'}  | ${null} | ${'null'}
    ${'ok'}       | ${0}    | ${'0'}
    ${'ok'}       | ${2.5}  | ${'2.5'}
  `('formats a $status variable of $value as "$expected"', ({ status, value, expected }) => {
    expect(formatUsedVarValue(usedVar({ status, value }))).toBe(expected);
  });
});
