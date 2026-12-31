import { isEmptyValue, isVisible, makeValueGetter } from './conditions';
import type { FieldValue, FileMeta, FormDefinition, FormField, FormInput, FormSection, FormValues } from './types';
import { buildFieldIndex, isInputField, isRepeatable, type FieldIndexEntry } from './utils';

type FormLike = Pick<FormDefinition, 'pages'> | FormInput;

/** Flat map of value path → message, e.g. `{ "email": "...", "guests.0.name": "...", "guests.root": "..." }`. */
export type ValidationErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[\d\s().-]{7,20}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;

function isFileMeta(v: unknown): v is FileMeta {
  return !!v && typeof v === 'object' && typeof (v as FileMeta).name === 'string' && typeof (v as FileMeta).size === 'number';
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Validates one value against its field definition. Returns an error message or undefined. */
export function validateField(field: FormField, value: unknown): string | undefined {
  if (!isInputField(field)) return undefined;
  const v = field.validation ?? {};
  const label = field.label?.trim() || 'This field';

  if (field.type === 'checkbox' || field.type === 'switch') {
    if (v.required && value !== true) return `${label} must be checked`;
    return undefined;
  }

  if (isEmptyValue(value)) return v.required ? `${label} is required` : undefined;

  switch (field.type) {
    case 'text':
    case 'textarea':
    case 'password':
    case 'email':
    case 'url':
    case 'phone': {
      if (typeof value !== 'string') return `${label} must be text`;
      const s = value.trim();
      if (v.minLength != null && s.length < v.minLength) return `Use at least ${plural(v.minLength, 'character')}`;
      if (v.maxLength != null && s.length > v.maxLength) return `Use at most ${plural(v.maxLength, 'character')}`;
      if (field.type === 'email' && !EMAIL_RE.test(s)) return 'Enter a valid email address';
      if (field.type === 'phone' && !PHONE_RE.test(s)) return 'Enter a valid phone number';
      if (field.type === 'url') {
        try {
          const u = new URL(s);
          if (!/^https?:$/.test(u.protocol)) throw new Error();
        } catch {
          return 'Enter a valid URL, starting with http:// or https://';
        }
      }
      if (v.pattern) {
        try {
          if (!new RegExp(v.pattern).test(s)) return v.patternMessage || 'The format is not valid';
        } catch {
          /* an invalid pattern in the definition should not block respondents */
        }
      }
      return undefined;
    }
    case 'number':
    case 'slider':
    case 'rating': {
      const n = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(n)) return `${label} must be a number`;
      const min = field.type === 'slider' ? (field.props.sliderMin ?? v.min) : field.type === 'rating' ? 1 : v.min;
      const max =
        field.type === 'slider' ? (field.props.sliderMax ?? v.max) : field.type === 'rating' ? (field.props.maxRating ?? 5) : v.max;
      if (min != null && n < min) return `Must be ${min} or more`;
      if (max != null && n > max) return `Must be ${max} or less`;
      return undefined;
    }
    case 'select':
    case 'radio': {
      const allowed = new Set((field.options ?? []).map((o) => o.value));
      if (typeof value !== 'string' || !allowed.has(value)) return 'Choose one of the options';
      return undefined;
    }
    case 'multiselect':
    case 'checkboxGroup': {
      if (!Array.isArray(value)) return 'Choose from the options';
      const allowed = new Set((field.options ?? []).map((o) => o.value));
      if (value.some((x) => typeof x !== 'string' || !allowed.has(x))) return 'Choose from the options';
      if (v.minSelected != null && value.length < v.minSelected) return `Choose at least ${v.minSelected}`;
      if (v.maxSelected != null && value.length > v.maxSelected) return `Choose at most ${v.maxSelected}`;
      return undefined;
    }
    case 'date':
    case 'time':
    case 'datetime': {
      const re = field.type === 'date' ? DATE_RE : field.type === 'time' ? TIME_RE : DATETIME_RE;
      if (typeof value !== 'string' || !re.test(value)) return `Enter a valid ${field.type === 'datetime' ? 'date and time' : field.type}`;
      if (v.minDate && value < v.minDate) return `Must be on or after ${v.minDate}`;
      if (v.maxDate && value > v.maxDate) return `Must be on or before ${v.maxDate}`;
      return undefined;
    }
    case 'file': {
      if (!Array.isArray(value) || !value.every(isFileMeta)) return 'Attach a valid file';
      const max = field.props.multipleFiles ? (v.maxFiles ?? 10) : 1;
      if (value.length > max) return `Attach at most ${plural(max, 'file')}`;
      if (v.maxFileSizeMb != null) {
        const tooBig = value.find((f) => f.size > v.maxFileSizeMb! * 1024 * 1024);
        if (tooBig) return `${tooBig.name} is larger than ${v.maxFileSizeMb} MB`;
      }
      return undefined;
    }
    default:
      return undefined;
  }
}

export interface ValidateOptions {
  /** Only validate these pages (used to validate one step at a time). */
  pageIds?: string[];
}

function validateSection(section: FormSection, values: FormValues, index: Map<string, FieldIndexEntry>, errors: ValidationErrors) {
  const rootGetter = makeValueGetter(index, values);
  if (!isVisible(section.condition, rootGetter)) return;

  if (isRepeatable(section)) {
    const repeat = section.repeat!;
    const raw = values[section.name];
    const rows = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
    if (rows.length < repeat.minItems) {
      errors[`${section.name}.root`] = `Add at least ${plural(repeat.minItems, (repeat.itemLabel || 'item').toLowerCase())}`;
    } else if (rows.length > repeat.maxItems) {
      errors[`${section.name}.root`] = `Add at most ${plural(repeat.maxItems, (repeat.itemLabel || 'item').toLowerCase())}`;
    }
    rows.forEach((row, i) => {
      const getter = makeValueGetter(index, values, { key: section.name, values: row ?? {} });
      for (const field of section.fields) {
        if (!isInputField(field) || !isVisible(field.condition, getter)) continue;
        const message = validateField(field, row?.[field.name]);
        if (message) errors[`${section.name}.${i}.${field.name}`] = message;
      }
    });
    return;
  }

  for (const field of section.fields) {
    if (!isInputField(field) || !isVisible(field.condition, rootGetter)) continue;
    const message = validateField(field, values[field.name]);
    if (message) errors[field.name] = message;
  }
}

/** Validates submitted values against the whole form (or some pages), honouring conditional logic. */
export function validateForm(form: FormLike, values: FormValues, options: ValidateOptions = {}): ValidationErrors {
  const errors: ValidationErrors = {};
  const index = buildFieldIndex(form);
  for (const page of form.pages) {
    if (options.pageIds && !options.pageIds.includes(page.id)) continue;
    for (const section of page.sections) validateSection(section, values, index, errors);
  }
  return errors;
}

export function defaultValueFor(field: FormField): FieldValue {
  if (field.defaultValue !== undefined && field.defaultValue !== null && field.defaultValue !== '') return field.defaultValue;
  switch (field.type) {
    case 'checkbox':
    case 'switch':
      return false;
    case 'multiselect':
    case 'checkboxGroup':
    case 'file':
      return [];
    case 'slider':
      return field.props.sliderMin ?? 0;
    case 'rating':
      return null;
    default:
      return '';
  }
}

export function buildRowDefaults(section: FormSection): Record<string, FieldValue> {
  const row: Record<string, FieldValue> = {};
  for (const field of section.fields) if (isInputField(field)) row[field.name] = defaultValueFor(field);
  return row;
}

export function buildDefaultValues(form: FormLike): FormValues {
  const values: FormValues = {};
  for (const page of form.pages) {
    for (const section of page.sections) {
      if (isRepeatable(section)) {
        const count = Math.max(1, section.repeat!.minItems);
        values[section.name] = Array.from({ length: count }, () => buildRowDefaults(section));
      } else {
        for (const field of section.fields) if (isInputField(field)) values[field.name] = defaultValueFor(field);
      }
    }
  }
  return values;
}

function coerce(field: FormField, value: unknown): unknown {
  if ((field.type === 'number' || field.type === 'slider' || field.type === 'rating') && value !== '' && value != null) {
    const n = Number(value);
    return Number.isFinite(n) ? n : value;
  }
  if (typeof value === 'string') return value.trim();
  return value;
}

/**
 * Keeps only known, visible fields and coerces numbers.
 * Hidden fields (by conditional logic) are dropped so stale answers aren't stored.
 */
export function sanitizeValues(form: FormLike, values: FormValues): FormValues {
  const out: FormValues = {};
  const index = buildFieldIndex(form);
  const rootGetter = makeValueGetter(index, values);
  for (const page of form.pages) {
    for (const section of page.sections) {
      if (!isVisible(section.condition, rootGetter)) continue;
      if (isRepeatable(section)) {
        const raw = values[section.name];
        const rows = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
        out[section.name] = rows.map((row) => {
          const getter = makeValueGetter(index, values, { key: section.name, values: row ?? {} });
          const clean: Record<string, unknown> = {};
          for (const field of section.fields) {
            if (isInputField(field) && isVisible(field.condition, getter)) clean[field.name] = coerce(field, row?.[field.name]);
          }
          return clean;
        });
        continue;
      }
      for (const field of section.fields) {
        if (isInputField(field) && isVisible(field.condition, rootGetter)) out[field.name] = coerce(field, values[field.name]);
      }
    }
  }
  return out;
}
