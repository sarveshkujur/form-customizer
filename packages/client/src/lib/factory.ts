import {
  createId,
  slugify,
  uniqueName,
  type FieldType,
  type FormField,
  type FormInput,
  type FormLayout,
  type FormPage,
  type FormSection,
  type FormSettings,
} from '@formsmith/shared';
import { BRAND } from '../theme/theme';
import { FIELD_REGISTRY } from './fieldRegistry';

export function defaultSettings(layout: FormLayout = 'single'): FormSettings {
  return {
    layout,
    submitLabel: 'Submit',
    successTitle: 'Thank you!',
    successMessage: 'Your response has been recorded.',
    showProgress: true,
    stepper: 'steps',
    theme: { primaryColor: BRAND.primary, radius: 12, inputVariant: 'outlined', background: 'mesh' },
  };
}

export function createField(type: FieldType, taken: Set<string>): FormField {
  const meta = FIELD_REGISTRY[type];
  const d = meta.defaults();
  const label = d.label ?? meta.label;
  const name = uniqueName(slugify(label), taken);
  taken.add(name);
  return {
    id: createId(),
    type,
    name,
    label,
    width: 12,
    ...d,
    validation: { ...d.validation },
    props: { ...d.props },
    options: d.options?.map((o) => ({ ...o, id: createId() })),
  };
}

export function createSection(title: string, taken: Set<string>, fields: FormField[] = []): FormSection {
  const name = uniqueName(slugify(title || 'section'), taken);
  taken.add(name);
  return { id: createId(), title, description: '', name, fields };
}

export function createPage(title: string, sections: FormSection[]): FormPage {
  return { id: createId(), title, description: '', sections };
}

export function createBlankForm(layout: FormLayout): FormInput {
  const taken = new Set<string>();
  const pages =
    layout === 'multistep'
      ? [
          createPage('Step 1', [createSection('Getting started', taken)]),
          createPage('Step 2', [createSection('A few more details', taken)]),
        ]
      : [createPage('Page 1', [createSection('Untitled section', taken)])];
  return {
    title: layout === 'multistep' ? 'Untitled multistep form' : 'Untitled form',
    description: '',
    status: 'draft',
    pages,
    settings: defaultSettings(layout),
  };
}

/** Deep-copies a field/section/page with fresh ids and non-colliding keys. */
export function cloneField(field: FormField, taken: Set<string>): FormField {
  const name = uniqueName(field.name, taken);
  taken.add(name);
  return {
    ...structuredClone(field),
    id: createId(),
    name,
    options: field.options?.map((o) => ({ ...o, id: createId() })),
  };
}

/** `taken` holds every key already in use; it is updated with the copy's keys. */
export function cloneSection(section: FormSection, taken: Set<string>): FormSection {
  const name = uniqueName(section.name, taken);
  taken.add(name);
  const idMap = new Map<string, string>();
  const fields = section.fields.map((f) => {
    const id = createId();
    idMap.set(f.id, id);
    const fieldName = uniqueName(f.name, taken);
    taken.add(fieldName);
    return { ...structuredClone(f), id, name: fieldName, options: f.options?.map((o) => ({ ...o, id: createId() })) };
  });
  // Rules inside the copy that pointed at fields of the original now point at the copies.
  for (const f of fields) {
    f.condition?.rules.forEach((r) => {
      if (idMap.has(r.fieldId)) r.fieldId = idMap.get(r.fieldId)!;
    });
  }
  return { ...structuredClone(section), id: createId(), name, title: `${section.title} (copy)`, fields };
}
