import type { Condition, ConditionRule, FormValues } from './types';
import type { FieldIndexEntry } from './utils';

export type ValueGetter = (fieldId: string) => unknown;

export function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null || value === false) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function asComparable(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'object' && !Array.isArray(value)) return JSON.stringify(value);
  return String(value).trim().toLowerCase();
}

export function evaluateRule(rule: ConditionRule, getValue: ValueGetter): boolean {
  const actual = getValue(rule.fieldId);
  const expected = (rule.value ?? '').trim().toLowerCase();

  switch (rule.operator) {
    case 'isEmpty':
      return isEmptyValue(actual);
    case 'isNotEmpty':
      return !isEmptyValue(actual);
    case 'equals':
      return Array.isArray(actual) ? actual.some((v) => asComparable(v) === expected) : asComparable(actual) === expected;
    case 'notEquals':
      return Array.isArray(actual) ? !actual.some((v) => asComparable(v) === expected) : asComparable(actual) !== expected;
    case 'contains':
      return Array.isArray(actual) ? actual.some((v) => asComparable(v) === expected) : asComparable(actual).includes(expected);
    case 'notContains':
      return Array.isArray(actual) ? !actual.some((v) => asComparable(v) === expected) : !asComparable(actual).includes(expected);
    case 'greaterThan':
    case 'lessThan': {
      const a = Number(actual);
      const b = Number(rule.value);
      if (isEmptyValue(actual) || !Number.isFinite(a) || !Number.isFinite(b)) return false;
      return rule.operator === 'greaterThan' ? a > b : a < b;
    }
    default:
      return false;
  }
}

/** Whether something guarded by `condition` should be visible. No condition → visible. */
export function isVisible(condition: Condition | undefined, getValue: ValueGetter): boolean {
  const rules = condition?.rules.filter((r) => r.fieldId) ?? [];
  if (!condition || rules.length === 0) return true;
  const matched = condition.match === 'all' ? rules.every((r) => evaluateRule(r, getValue)) : rules.some((r) => evaluateRule(r, getValue));
  return condition.action === 'show' ? matched : !matched;
}

/**
 * Builds a getter that resolves a field id to its current value.
 * Inside a repeatable section, sibling fields resolve against the current row.
 */
export function makeValueGetter(
  index: Map<string, FieldIndexEntry>,
  values: FormValues,
  row?: { key: string; values: Record<string, unknown> },
): ValueGetter {
  return (fieldId) => {
    const entry = index.get(fieldId);
    if (!entry) return undefined;
    if (entry.repeatKey) {
      return row && row.key === entry.repeatKey ? row.values?.[entry.field.name] : undefined;
    }
    return values[entry.field.name];
  };
}

/**
 * The value paths (react-hook-form style) a condition depends on.
 * Lets the renderer subscribe to just those values instead of the whole form.
 */
export function conditionDependencies(
  condition: Condition | undefined,
  index: Map<string, FieldIndexEntry>,
  rowPath?: { key: string; path: string },
): string[] {
  if (!condition) return [];
  const deps: string[] = [];
  for (const rule of condition.rules) {
    const entry = index.get(rule.fieldId);
    if (!entry) continue;
    if (entry.repeatKey) {
      if (rowPath && rowPath.key === entry.repeatKey) deps.push(`${rowPath.path}.${entry.field.name}`);
    } else {
      deps.push(entry.field.name);
    }
  }
  return deps;
}
