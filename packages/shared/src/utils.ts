import {
  STATIC_FIELD_TYPES,
  type FieldType,
  type FormDefinition,
  type FormField,
  type FormInput,
  type FormPage,
  type FormSection,
  type InputFieldType,
} from './types';

export function createId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) return c.randomUUID().replace(/-/g, '').slice(0, 16);
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function isInputType(type: FieldType): type is InputFieldType {
  return !(STATIC_FIELD_TYPES as readonly string[]).includes(type);
}

export function isInputField(field: FormField): boolean {
  return isInputType(field.type);
}

export function isRepeatable(section: FormSection): boolean {
  return Boolean(section.repeat?.enabled);
}

/** Turns "First name" into "first_name". */
export function slugify(label: string): string {
  const slug = label
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  if (!slug) return 'field';
  return /^[0-9]/.test(slug) ? `f_${slug}` : slug;
}

export interface FieldLocation {
  field: FormField;
  section: FormSection;
  page: FormPage;
  pageIndex: number;
  sectionIndex: number;
  fieldIndex: number;
}

type FormLike = Pick<FormDefinition, 'pages'> | FormInput;

export function* iterateFields(form: FormLike): Generator<FieldLocation> {
  for (let pageIndex = 0; pageIndex < form.pages.length; pageIndex++) {
    const page = form.pages[pageIndex];
    for (let sectionIndex = 0; sectionIndex < page.sections.length; sectionIndex++) {
      const section = page.sections[sectionIndex];
      for (let fieldIndex = 0; fieldIndex < section.fields.length; fieldIndex++) {
        yield { field: section.fields[fieldIndex], section, page, pageIndex, sectionIndex, fieldIndex };
      }
    }
  }
}

export function getAllFields(form: FormLike): FormField[] {
  return Array.from(iterateFields(form), (l) => l.field);
}

export function countInputFields(form: FormLike): number {
  let n = 0;
  for (const { field } of iterateFields(form)) if (isInputField(field)) n++;
  return n;
}

export interface FieldIndexEntry {
  field: FormField;
  section: FormSection;
  page: FormPage;
  /** Set when the field lives inside a repeatable section. */
  repeatKey?: string;
}

/** id → field location. Used to resolve condition rules (which reference field ids). */
export function buildFieldIndex(form: FormLike): Map<string, FieldIndexEntry> {
  const index = new Map<string, FieldIndexEntry>();
  for (const { field, section, page } of iterateFields(form)) {
    index.set(field.id, {
      field,
      section,
      page,
      repeatKey: isRepeatable(section) ? section.name : undefined,
    });
  }
  return index;
}

/** Returns `base`, or `base_2`, `base_3`… so that it doesn't collide with `taken`. */
export function uniqueName(base: string, taken: Set<string>): string {
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}_${i}`)) i++;
  return `${base}_${i}`;
}

/** Every key used for data: field names and repeatable section names. */
export function collectNames(form: FormLike, exceptId?: string): Set<string> {
  const names = new Set<string>();
  for (const page of form.pages) {
    for (const section of page.sections) {
      if (section.id !== exceptId && isRepeatable(section)) names.add(section.name);
      for (const field of section.fields) if (field.id !== exceptId) names.add(field.name);
    }
  }
  return names;
}

export function getByPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj;
  for (const key of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = (cur as Record<string, unknown>)[key];
  }
  return cur;
}
