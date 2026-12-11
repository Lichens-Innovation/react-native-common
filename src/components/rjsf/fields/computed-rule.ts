import type { RJSFSchema } from '@rjsf/utils';
import jsonLogic, { type RulesLogic, type AdditionalOperation } from 'json-logic-js';
import type { LiveEntry } from '../root-form-data-context';

/**
 * The computed field's rule mode (EN-611): a JSON Logic rule in `ui:options.rule`, evaluated against
 * the form data — or, inside a repeatable-section item, against the form data with that item's own
 * fields on top. Same contract as the web computed field (SPOTD-1441). See docs/forms-computed-field.md.
 */

export type RuleLogic = RulesLogic<AdditionalOperation>;
export type ComputedValue = string | number | boolean;
export type Scope = Record<string, unknown>;
type PathSegment = string | number;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/**
 * The rule as JSON Logic, or null when it is not one. A builder may store the rule as JSON text, so a
 * string is parsed; what is not an object or an array after that is not a rule.
 */
export const parseRule = (raw: unknown): RuleLogic | null => {
  const value = typeof raw === 'string' ? parseJson(raw) : raw;

  return value !== null && typeof value === 'object' ? (value as RuleLogic) : null;
};

/** The form data with the values a top-level widget published ahead of rjsf's change cycle on top. */
const overlayLive = (
  rootData: Scope | undefined,
  live: ReadonlyMap<string, LiveEntry>,
  idPrefix: string,
  idSeparator: string
): Scope => {
  const scope: Scope = { ...(rootData ?? {}) };
  live.forEach((entry, fieldId) => {
    if (fieldId === [idPrefix, entry.slug].join(idSeparator)) scope[entry.slug] = entry.value;
  });

  return scope;
};

type ScopeArgs = {
  rootData: Scope | undefined;
  live: ReadonlyMap<string, LiveEntry>;
  /** The field's own path, e.g. `['observations', 0, 'niveau']`. */
  path: readonly PathSegment[];
  idPrefix: string;
  idSeparator: string;
};

/**
 * What a rule reads: the whole form data at the top level; inside a repeatable-section item, the form
 * data with each enclosing item's fields merged on top, outer to inner, so the nearest item wins.
 * Plain object sections are not merged: a rule reads them with a dotted `var`.
 */
export const buildRuleScope = ({ rootData, live, path, idPrefix, idSeparator }: ScopeArgs): Scope => {
  let scope = overlayLive(rootData, live, idPrefix, idSeparator);
  let node: unknown = scope;
  for (const segment of path.slice(0, -1)) {
    node = isPlainObject(node) || Array.isArray(node) ? (node as Record<PathSegment, unknown>)[segment] : undefined;
    if (typeof segment === 'number' && isPlainObject(node)) scope = { ...scope, ...node };
  }

  return scope;
};

/** The rule's result, or null when it throws (an unknown operation, a malformed argument). */
export const evaluateRule = (rule: RuleLogic, scope: Scope): unknown => {
  try {
    return jsonLogic.apply(rule, scope);
  } catch {
    return null;
  }
};

const TYPE_CHECKS: Record<string, (value: unknown) => boolean> = {
  string: (value) => typeof value === 'string',
  number: (value) => typeof value === 'number' && Number.isFinite(value),
  integer: (value) => typeof value === 'number' && Number.isInteger(value),
  boolean: (value) => typeof value === 'boolean',
};

/** Whether a value fits the field's schema type: a result that does not is treated as no result. */
export const matchesSchemaType = (value: unknown, schemaType: RJSFSchema['type']): value is ComputedValue => {
  const types = Array.isArray(schemaType) ? schemaType : [schemaType];

  return types.some((type) => typeof type === 'string' && TYPE_CHECKS[type]?.(value) === true);
};

/** The value to show and store: the result when it fits the schema type, numbers rounded to `precision`. */
export const normalizeResult = (
  value: unknown,
  schemaType: RJSFSchema['type'],
  precision: number
): ComputedValue | null => {
  if (!matchesSchemaType(value, schemaType)) return null;

  return typeof value === 'number' ? Number(value.toFixed(precision)) : value;
};

/** Operations whose arguments after the first are evaluated per element, not against the form data. */
const ELEMENT_SCOPED_OPS = new Set(['map', 'filter', 'reduce', 'all', 'some', 'none']);

const collectInto = (node: unknown, names: Set<string>): void => {
  if (Array.isArray(node)) {
    node.forEach((child) => collectInto(child, names));
    return;
  }
  if (!isPlainObject(node)) return;
  Object.entries(node).forEach(([operation, args]) => collectOperation(operation, args, names));
};

const collectVarName = (args: unknown, names: Set<string>): void => {
  const path = Array.isArray(args) ? args[0] : args;
  if (typeof path === 'object' && path !== null) {
    collectInto(path, names);
    return;
  }
  const first = path === undefined || path === null ? '' : String(path).split('.')[0];
  if (first) names.add(first);
};

const collectOperation = (operation: string, args: unknown, names: Set<string>): void => {
  if (operation === 'var') {
    collectVarName(args, names);
    return;
  }
  if (!ELEMENT_SCOPED_OPS.has(operation) || !Array.isArray(args)) {
    collectInto(args, names);
    return;
  }
  // The array source is read from the form data; so is reduce's initial value.
  collectInto(args[0], names);
  if (operation === 'reduce') collectInto(args[2], names);
};

/**
 * The form-data variables a rule reads, by the first segment of each `var` path, in order of first
 * use. Arguments evaluated per element (`filter`, `map`, `reduce`, `all`, `some`, `none`) read the
 * element, `current` or `accumulator`, so they are skipped.
 */
export const collectRuleVars = (rule: RuleLogic): string[] => {
  const names = new Set<string>();
  collectInto(rule, names);

  return Array.from(names);
};

const propertyTitles = (schema: RJSFSchema | undefined): Record<string, string> => {
  const properties = (schema?.properties ?? {}) as Record<string, RJSFSchema>;
  const titles: Record<string, string> = {};
  Object.entries(properties).forEach(([name, property]) => {
    if (typeof property?.title === 'string') titles[name] = property.title;
  });

  return titles;
};

const childSchema = (schema: RJSFSchema | undefined, segment: PathSegment): RJSFSchema | undefined => {
  if (typeof segment === 'number') return isPlainObject(schema?.items) ? (schema.items as RJSFSchema) : undefined;
  const properties = schema?.properties as Record<string, RJSFSchema> | undefined;

  return properties?.[segment];
};

/** The titles of the variables in scope, resolved like the scope itself: the nearest item wins. */
export const buildScopeTitles = (
  rootSchema: RJSFSchema | undefined,
  path: readonly PathSegment[]
): Record<string, string> => {
  let titles = propertyTitles(rootSchema);
  let schema = rootSchema;
  for (const segment of path.slice(0, -1)) {
    schema = childSchema(schema, segment);
    if (typeof segment === 'number') titles = { ...titles, ...propertyTitles(schema) };
  }

  return titles;
};

const MAX_VALUE_TEXT = 200;

/** A scope value for the info dialog: compact JSON, cut short when long; `absent` when undefined. */
export const describeScopeValue = (value: unknown, absentLabel: string): string => {
  if (value === undefined) return absentLabel;
  const text = JSON.stringify(value) ?? String(value);

  return text.length > MAX_VALUE_TEXT ? `${text.slice(0, MAX_VALUE_TEXT)}…` : text;
};

type DisplayLabels = { yes: string; no: string };

/** The text the field shows: text as is, numbers as stored, booleans as Yes / No, « — » for no result. */
export const formatComputedValue = (value: ComputedValue | null, labels: DisplayLabels): string => {
  if (value === null) return '—';
  if (typeof value === 'boolean') return value ? labels.yes : labels.no;

  return String(value);
};
