import { getRjsfDisplayLabel, getRjsfLabelColor } from '@lichens-innovation/ts-common/rjsf';
import { DEFAULT_ID_PREFIX, DEFAULT_ID_SEPARATOR, type FieldProps, type RJSFSchema } from '@rjsf/utils';
import Mexp from 'math-expression-evaluator';
import { useEffect, useMemo, useRef, useState, type FunctionComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton, Text, TextInput } from 'react-native-paper';
import { useAppTheme } from '../../../theme';
import { mergeLabelColorTheme } from '../label-color-theme';
import { DialogCloseOnly } from '../../dialogs/dialog-close-only';
import { useRootFormSnapshot, type LiveEntry } from '../root-form-data-context';
import {
  buildRuleScope,
  buildScopeTitles,
  collectRuleVars,
  describeScopeValue,
  evaluateRule,
  formatComputedValue,
  matchesSchemaType,
  normalizeResult,
  parseRule,
  type ComputedValue,
  type RuleLogic,
  type Scope,
} from './computed-rule';

type ComputedFieldOptions = {
  /** A JSON Logic rule (object, or its JSON text). When present, `formula` is ignored. */
  rule?: unknown;
  formula?: string;
  precision?: number;
  unit?: string;
  showInfoButton?: boolean;
  labelColor?: string;
};

const SLUG_PATTERN = /\{([a-zA-Z_$][a-zA-Z0-9_$]*)\}/g;

const mexp = new Mexp();

type VarStatus = 'ok' | 'missing' | 'rejected';
type UsedVar = { name: string; title: string | null; value: number | null; status: VarStatus };

type ResolveResult = {
  expression: string;
  missing: string[];
  rejected: string[];
  usedVars: UsedVar[];
};

type ResolveArgs = {
  formula: string;
  rootData: Record<string, unknown> | undefined;
  rootSchema: RJSFSchema | undefined;
  /** Values a widget has published ahead of rjsf's change cycle, keyed by rjsf field id. */
  live: ReadonlyMap<string, LiveEntry>;
  idPrefix: string;
  idSeparator: string;
};

/**
 * Whether a value is a DynamicFetchField answer: an object wrapper — `{ data, fetched_at,
 * manually_edited, feature_uuid }` — because a fetched value has to carry the moment and the entity
 * it was read from. The number a formula wants is inside it. A fetch that found nothing leaves `data`
 * out, so `feature_uuid` alone also identifies one.
 */
const isFetchedAnswer = (value: unknown): value is { data?: unknown } =>
  value !== null && typeof value === 'object' && !Array.isArray(value) && ('data' in value || 'feature_uuid' in value);

const resolveFormula = ({ formula, rootData, rootSchema, live, idPrefix, idSeparator }: ResolveArgs): ResolveResult => {
  const missing: string[] = [];
  const rejected: string[] = [];
  const usedVarsMap = new Map<string, UsedVar>();
  const properties = (rootSchema?.properties ?? {}) as Record<string, RJSFSchema>;

  const expression = formula.replace(SLUG_PATTERN, (_match, slug: string) => {
    const propSchema = properties[slug];
    const title = typeof propSchema?.title === 'string' ? propSchema.title : null;
    const propType = propSchema?.type;
    // A live entry is the value the widget just parsed, one rjsf cycle ahead of rootData. Read it by
    // presence, not by `??`: a cleared field publishes an entry holding `undefined`, and falling back
    // to rootData there would keep showing a number for a field the user just emptied (SPOTD-621).
    const liveEntry = live.get([idPrefix, slug].join(idSeparator));
    const rawValue = liveEntry ? liveEntry.value : rootData?.[slug];
    const raw = isFetchedAnswer(rawValue) ? rawValue.data : rawValue;
    const isNumericSchema = propType === 'number' || propType === 'integer';
    // An object-typed property counts as a source when it is a fetched answer, or is not answered at
    // all yet — a field waiting on its fetch has a MISSING value, which is what the info dialog
    // should say. An object that is answered and is not a wrapper (a compliance row, a repeatable
    // section) really is the wrong kind of field, and is still reported as such.
    const isFetchedSource =
      propType === 'object' && (isFetchedAnswer(rawValue) || rawValue === undefined || rawValue === null);
    if (!isNumericSchema && !isFetchedSource) {
      rejected.push(slug);
      if (!usedVarsMap.has(slug)) usedVarsMap.set(slug, { name: slug, title, value: null, status: 'rejected' });
      return '0';
    }
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      missing.push(slug);
      if (!usedVarsMap.has(slug)) usedVarsMap.set(slug, { name: slug, title, value: null, status: 'missing' });
      return '0';
    }
    if (!usedVarsMap.has(slug)) usedVarsMap.set(slug, { name: slug, title, value: raw, status: 'ok' });
    return `(${raw})`;
  });

  return { expression, missing, rejected, usedVars: Array.from(usedVarsMap.values()) };
};

type FormulaResult = { computed: number | null; usedVars: UsedVar[] };

const evaluateFormula = (args: ResolveArgs & { precision: number }): FormulaResult => {
  if (!args.formula) return { computed: null, usedVars: [] };
  const resolved = resolveFormula(args);
  if (resolved.missing.length > 0 || resolved.rejected.length > 0) {
    return { computed: null, usedVars: resolved.usedVars };
  }
  try {
    const value = mexp.eval(resolved.expression);
    const computed = Number.isFinite(value) ? Number(value.toFixed(args.precision)) : null;
    return { computed, usedVars: resolved.usedVars };
  } catch {
    return { computed: null, usedVars: resolved.usedVars };
  }
};

type RuleResult = { rule: RuleLogic | null; scope: Scope; computed: ComputedValue | null };

type RuleArgs = {
  rawRule: unknown;
  schemaType: RJSFSchema['type'];
  precision: number;
  rootData: Record<string, unknown> | undefined;
  live: ReadonlyMap<string, LiveEntry>;
  path: readonly (string | number)[];
  idPrefix: string;
  idSeparator: string;
};

const evaluateRuleField = ({ rawRule, schemaType, precision, ...scopeArgs }: RuleArgs): RuleResult => {
  const rule = parseRule(rawRule);
  const scope = buildRuleScope(scopeArgs);
  const computed = rule === null ? null : normalizeResult(evaluateRule(rule, scope), schemaType, precision);

  return { rule, scope, computed };
};

const isNumericType = (schemaType: RJSFSchema['type']): boolean =>
  matchesSchemaType(0, schemaType) || matchesSchemaType(0.5, schemaType);

/** Whether the stored value can stand on the first pass: a value of the kind the field produces. */
const isUsableStoredValue = (formData: unknown, isRuleMode: boolean, schemaType: RJSFSchema['type']): boolean =>
  isRuleMode ? matchesSchemaType(formData, schemaType) : typeof formData === 'number' && Number.isFinite(formData);

const FormulaDetails: FunctionComponent<{ formula: string; usedVars: UsedVar[] }> = ({ formula, usedVars }) => {
  const styles = useStyles();
  const { t } = useTranslation();

  return (
    <View style={styles.dialogContent}>
      <Text variant="labelMedium">{t('common:computedField.formula')}</Text>
      <Text variant="bodyMedium" style={styles.mono}>
        {formula}
      </Text>
      {usedVars.length > 0 ? (
        <>
          <Text variant="labelMedium" style={styles.varsHeader}>
            {t('common:computedField.variables')}
          </Text>
          {usedVars.map((v) => {
            const isBad = v.status !== 'ok';
            const valueText =
              v.status === 'rejected'
                ? t('common:computedField.notANumberField')
                : v.value === null
                  ? 'null'
                  : String(v.value);
            const nameLabel = v.title ? `${v.name}: ${v.title}` : v.name;
            return (
              <Text key={v.name} variant="bodyMedium" style={[styles.mono, isBad ? styles.varBad : undefined]}>
                {nameLabel} = {valueText}
              </Text>
            );
          })}
        </>
      ) : null}
    </View>
  );
};

type RuleDetailsProps = {
  rawRule: unknown;
  rule: RuleLogic | null;
  scope: Scope;
  rootSchema: RJSFSchema | undefined;
  path: readonly (string | number)[];
};

const RuleDetails: FunctionComponent<RuleDetailsProps> = ({ rawRule, rule, scope, rootSchema, path }) => {
  const styles = useStyles();
  const { t } = useTranslation();
  const names = rule === null ? [] : collectRuleVars(rule);
  const titles = buildScopeTitles(rootSchema, path);
  const ruleText = rule === null ? String(rawRule) : JSON.stringify(rule, null, 2);

  return (
    <View style={styles.dialogContent}>
      <Text variant="labelMedium">{t('common:computedField.rule')}</Text>
      <Text variant="bodySmall" style={styles.mono}>
        {ruleText}
      </Text>
      {names.length > 0 ? (
        <>
          <Text variant="labelMedium" style={styles.varsHeader}>
            {t('common:computedField.variables')}
          </Text>
          {names.map((name) => {
            const nameLabel = titles[name] ? `${name}: ${titles[name]}` : name;
            const valueText = describeScopeValue(scope[name], t('common:computedField.absent'));
            return (
              <Text key={name} variant="bodyMedium" style={styles.mono}>
                {nameLabel} = {valueText}
              </Text>
            );
          })}
        </>
      ) : null}
    </View>
  );
};

export const ComputedField: FunctionComponent<FieldProps<unknown, RJSFSchema>> = ({
  formData,
  onChange,
  schema,
  uiSchema,
  registry,
  required,
  fieldPathId,
  id,
}) => {
  const styles = useStyles();
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { height: windowHeight } = useWindowDimensions();
  const [infoVisible, setInfoVisible] = useState(false);

  const options = (uiSchema?.['ui:options'] ?? {}) as ComputedFieldOptions;
  // A rule, when there is one, takes over: the formula is then ignored (EN-611).
  const isRuleMode = options.rule !== undefined;
  const rawRule = options.rule;
  const formula = typeof options.formula === 'string' ? options.formula : '';
  const precision = typeof options.precision === 'number' ? options.precision : 2;
  const unit = typeof options.unit === 'string' ? options.unit : undefined;
  const showInfoButton = options.showInfoButton !== false && (isRuleMode || formula !== '');
  const schemaType = schema.type;
  // A unit belongs to a number: a text or yes/no rule result never shows one.
  const shownUnit = !isRuleMode || isNumericType(schemaType) ? unit : undefined;

  const label = typeof schema.title === 'string' ? schema.title : '';
  const hideLabel = uiSchema?.['ui:options']?.label === false;
  const displayLabel = getRjsfDisplayLabel({ label, required, hideLabel });
  const labelColorTheme = mergeLabelColorTheme(theme, getRjsfLabelColor(options));

  const { data: rootData, live } = useRootFormSnapshot();
  const rootSchema = registry?.rootSchema as RJSFSchema | undefined;
  // Optional like the rootSchema read above: a field rendered outside a Form (a unit test with a
  // hand-built registry) must not crash on a missing globalFormOptions.
  const idPrefix = registry?.globalFormOptions?.idPrefix ?? DEFAULT_ID_PREFIX;
  const idSeparator = registry?.globalFormOptions?.idSeparator ?? DEFAULT_ID_SEPARATOR;

  const baseId = fieldPathId?.$id ?? id ?? 'computedField';
  const fieldPath = fieldPathId?.path ?? [];
  // The path array is rebuilt on every render; its text is what the memo below depends on.
  const pathKey = JSON.stringify(fieldPath);

  const formulaResult = useMemo(
    () =>
      isRuleMode
        ? null
        : evaluateFormula({ formula, rootData, rootSchema, live, idPrefix, idSeparator, precision }),
    [isRuleMode, formula, rootData, live, rootSchema, precision, idPrefix, idSeparator]
  );
  const ruleResult = useMemo(
    () =>
      isRuleMode
        ? evaluateRuleField({ rawRule, schemaType, precision, rootData, live, path: fieldPath, idPrefix, idSeparator })
        : null,
    // fieldPath is followed through pathKey.
    [isRuleMode, rawRule, schemaType, precision, rootData, live, pathKey, idPrefix, idSeparator]
  );
  const computed: ComputedValue | null = ruleResult ? ruleResult.computed : (formulaResult?.computed ?? null);
  const displayText = formatComputedValue(computed, {
    yes: t('common:computedField.yes'),
    no: t('common:computedField.no'),
  });

  // Writing back on mount marked a form dirty with no user action — the screen diffs rjsf's formData
  // against the baseline it captured at open — and cost a full rjsf change cycle while the form was
  // still appearing. A stored value of the kind the field produces therefore stands until a
  // dependency actually changes; only a genuinely absent one is seeded (SPOTD-621).
  const hasSettledFirstPassRef = useRef(false);

  useEffect(() => {
    const isFirstPass = !hasSettledFirstPassRef.current;
    hasSettledFirstPassRef.current = true;
    const storedIsUsable = isUsableStoredValue(formData, isRuleMode, schemaType);

    if (computed === null) {
      if (formData === undefined || isFirstPass) return;
      onChange(undefined as unknown, fieldPath, undefined, baseId);
      return;
    }
    if (computed === formData) return;
    if (isFirstPass && storedIsUsable) return;
    onChange(computed as unknown, fieldPath, undefined, baseId);
    // fieldPath/baseId derived from stable id; intentionally omitted from deps to avoid loops
  }, [computed]);

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <TextInput
          mode="outlined"
          label={displayLabel}
          value={displayText}
          editable={false}
          style={styles.input}
          outlineColor={theme.colors.outline}
          theme={labelColorTheme}
          right={shownUnit ? <TextInput.Affix text={shownUnit} /> : undefined}
        />
        {showInfoButton ? (
          <IconButton
            icon="information-outline"
            size={20}
            onPress={() => setInfoVisible(true)}
            accessibilityLabel={t('common:computedField.showDetails')}
          />
        ) : null}
      </View>

      <DialogCloseOnly
        isVisible={infoVisible}
        onClose={() => setInfoVisible(false)}
        title={displayLabel || t(isRuleMode ? 'common:computedField.rule' : 'common:computedField.formula')}
        content={
          // A pretty-printed rule runs far past the screen's height: the details scroll inside the dialog.
          <ScrollView style={{ maxHeight: windowHeight * 0.6 }}>
            {ruleResult ? (
              <RuleDetails
                rawRule={rawRule}
                rule={ruleResult.rule}
                scope={ruleResult.scope}
                rootSchema={rootSchema}
                path={fieldPath}
              />
            ) : (
              <FormulaDetails formula={formula} usedVars={formulaResult?.usedVars ?? []} />
            )}
          </ScrollView>
        }
      />
    </View>
  );
};

const useStyles = () => {
  const theme = useAppTheme();

  return useMemo(
    () =>
      StyleSheet.create({
        container: {
          marginVertical: theme.spacing(0.5),
        },
        row: {
          flexDirection: 'row',
          alignItems: 'center',
        },
        input: {
          flex: 1,
          marginVertical: theme.spacing(0.5),
        },
        dialogContent: {
          gap: theme.spacing(0.5),
        },
        mono: {
          fontFamily: 'monospace',
        },
        warning: {
          marginTop: theme.spacing(1),
          color: theme.colors.error,
        },
        varsHeader: {
          marginTop: theme.spacing(1),
        },
        varBad: {
          color: theme.colors.error,
        },
      }),
    [theme]
  );
};
