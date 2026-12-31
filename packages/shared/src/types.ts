/**
 * The form definition model.
 *
 *   Form ─┬─ settings (layout: single | multistep, theme, labels)
 *         └─ pages[]          (one page = one step in a multistep form)
 *              └─ sections[]  (cards; may be repeatable and/or conditional)
 *                   └─ fields[]  (laid out on a 12-column grid)
 */

export const INPUT_FIELD_TYPES = [
  'text',
  'textarea',
  'email',
  'number',
  'phone',
  'url',
  'password',
  'select',
  'multiselect',
  'radio',
  'checkboxGroup',
  'checkbox',
  'switch',
  'date',
  'time',
  'datetime',
  'slider',
  'rating',
  'file',
] as const;

export const STATIC_FIELD_TYPES = ['heading', 'paragraph', 'divider'] as const;

export const FIELD_TYPES = [...INPUT_FIELD_TYPES, ...STATIC_FIELD_TYPES] as const;

export type InputFieldType = (typeof INPUT_FIELD_TYPES)[number];
export type StaticFieldType = (typeof STATIC_FIELD_TYPES)[number];
export type FieldType = (typeof FIELD_TYPES)[number];

/** Column spans on a 12-column grid. */
export const FIELD_WIDTHS = [12, 9, 8, 6, 4, 3] as const;
export type FieldWidth = (typeof FIELD_WIDTHS)[number];

export interface FieldOption {
  id: string;
  label: string;
  value: string;
}

export const CONDITION_OPERATORS = [
  'equals',
  'notEquals',
  'contains',
  'notContains',
  'greaterThan',
  'lessThan',
  'isEmpty',
  'isNotEmpty',
] as const;
export type ConditionOperator = (typeof CONDITION_OPERATORS)[number];

export interface ConditionRule {
  id: string;
  /** Id of the field whose value is tested (ids survive renames). */
  fieldId: string;
  operator: ConditionOperator;
  value?: string;
}

export interface Condition {
  action: 'show' | 'hide';
  match: 'all' | 'any';
  rules: ConditionRule[];
}

export interface FieldValidation {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  patternMessage?: string;
  minSelected?: number;
  maxSelected?: number;
  maxFileSizeMb?: number;
  maxFiles?: number;
  minDate?: string;
  maxDate?: string;
}

export interface FieldProps {
  /** textarea */
  rows?: number;
  /** number / slider */
  step?: number;
  sliderMin?: number;
  sliderMax?: number;
  /** rating */
  maxRating?: number;
  /** file */
  accept?: string;
  multipleFiles?: boolean;
  /** paragraph */
  content?: string;
  /** heading */
  level?: 'h4' | 'h5' | 'h6';
  /** radio / checkbox group */
  direction?: 'vertical' | 'horizontal';
  /** text-like adornments */
  prefix?: string;
  suffix?: string;
}

export interface FileMeta {
  name: string;
  size: number;
  type: string;
}

export type FieldValue = string | number | boolean | string[] | FileMeta[] | null;

export interface FormField {
  id: string;
  type: FieldType;
  /** Key used in submitted data. Unique within the form. */
  name: string;
  label: string;
  placeholder?: string;
  helpText?: string;
  defaultValue?: FieldValue;
  width: FieldWidth;
  options?: FieldOption[];
  validation: FieldValidation;
  props: FieldProps;
  condition?: Condition;
}

export interface RepeatConfig {
  enabled: boolean;
  minItems: number;
  maxItems: number;
  addLabel: string;
  itemLabel: string;
}

export interface FormSection {
  id: string;
  title: string;
  description?: string;
  /** Key for repeatable sections: values are stored as `values[name] = [{...}, ...]`. */
  name: string;
  fields: FormField[];
  repeat?: RepeatConfig;
  condition?: Condition;
}

export interface FormPage {
  id: string;
  title: string;
  description?: string;
  sections: FormSection[];
}

export type FormLayout = 'single' | 'multistep';
export type FormStatus = 'draft' | 'published';

export interface FormTheme {
  primaryColor: string;
  radius: number;
  inputVariant: 'outlined' | 'filled' | 'standard';
  background: 'plain' | 'gradient' | 'mesh';
}

export interface FormSettings {
  layout: FormLayout;
  submitLabel: string;
  successTitle: string;
  successMessage: string;
  showProgress: boolean;
  stepper: 'steps' | 'progress';
  theme: FormTheme;
}

export interface FormDefinition {
  id: string;
  title: string;
  description: string;
  status: FormStatus;
  pages: FormPage[];
  settings: FormSettings;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/** What the client sends when creating or saving a form. */
export type FormInput = Pick<FormDefinition, 'title' | 'description' | 'status' | 'pages' | 'settings'>;

export interface FormSummary {
  id: string;
  title: string;
  description: string;
  status: FormStatus;
  layout: FormLayout;
  pageCount: number;
  fieldCount: number;
  submissionCount: number;
  primaryColor: string;
  createdAt: string;
  updatedAt: string;
}

export type FormValues = Record<string, unknown>;

export interface Submission {
  id: string;
  formId: string;
  formVersion: number;
  data: FormValues;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
