import { describe, expect, it } from 'vitest';
import { buildDefaultValues, sanitizeValues, validateForm } from './validate';
import { formInputSchema } from './schema';
import type { FormField, FormInput } from './types';

const field = (over: Partial<FormField> & Pick<FormField, 'id' | 'type' | 'name'>): FormField => ({
  label: over.name,
  width: 12,
  validation: {},
  props: {},
  ...over,
});

const form: FormInput = {
  title: 'Event',
  description: '',
  status: 'published',
  settings: {
    layout: 'multistep',
    submitLabel: 'Send',
    successTitle: 'Thanks',
    successMessage: '',
    showProgress: true,
    stepper: 'steps',
    theme: { primaryColor: '#6750f8', radius: 12, inputVariant: 'outlined', background: 'mesh' },
  },
  pages: [
    {
      id: 'p1',
      title: 'You',
      sections: [
        {
          id: 's1',
          title: 'About you',
          name: 'about',
          fields: [
            field({ id: 'f_email', type: 'email', name: 'email', validation: { required: true } }),
            field({
              id: 'f_attend',
              type: 'radio',
              name: 'attending',
              validation: { required: true },
              options: [
                { id: 'o1', label: 'Yes', value: 'yes' },
                { id: 'o2', label: 'No', value: 'no' },
              ],
            }),
            field({
              id: 'f_reason',
              type: 'textarea',
              name: 'reason',
              validation: { required: true },
              condition: { action: 'show', match: 'all', rules: [{ id: 'r1', fieldId: 'f_attend', operator: 'equals', value: 'no' }] },
            }),
          ],
        },
      ],
    },
    {
      id: 'p2',
      title: 'Guests',
      sections: [
        {
          id: 's2',
          title: 'Guests',
          name: 'guests',
          repeat: { enabled: true, minItems: 1, maxItems: 3, addLabel: 'Add guest', itemLabel: 'Guest' },
          fields: [
            field({ id: 'f_gname', type: 'text', name: 'guest_name', validation: { required: true } }),
            field({ id: 'f_veg', type: 'checkbox', name: 'vegetarian' }),
            field({
              id: 'f_diet',
              type: 'text',
              name: 'diet_notes',
              validation: { required: true },
              condition: { action: 'show', match: 'all', rules: [{ id: 'r2', fieldId: 'f_veg', operator: 'isNotEmpty' }] },
            }),
          ],
          condition: { action: 'show', match: 'all', rules: [{ id: 'r3', fieldId: 'f_attend', operator: 'equals', value: 'yes' }] },
        },
      ],
    },
  ],
};

describe('validateForm', () => {
  it('passes the schema', () => {
    expect(formInputSchema.safeParse(form).success).toBe(true);
  });

  it('builds defaults including one row per repeatable section', () => {
    const values = buildDefaultValues(form);
    expect(values).toMatchObject({ email: '', attending: '', reason: '', guests: [{ guest_name: '', vegetarian: false, diet_notes: '' }] });
  });

  it('reports required and format errors', () => {
    const errors = validateForm(form, { email: 'nope', attending: '' }, { pageIds: ['p1'] });
    expect(errors.email).toMatch(/valid email/);
    expect(errors.attending).toMatch(/required/);
    expect(errors.reason).toBeUndefined();
  });

  it('applies conditional logic to fields', () => {
    const errors = validateForm(form, { email: 'a@b.co', attending: 'no', reason: '' });
    expect(errors.reason).toMatch(/required/);
    expect(Object.keys(errors).some((k) => k.startsWith('guests'))).toBe(false);
  });

  it('validates repeatable rows with row-scoped conditions', () => {
    const errors = validateForm(form, {
      email: 'a@b.co',
      attending: 'yes',
      guests: [
        { guest_name: 'Asha', vegetarian: true, diet_notes: '' },
        { guest_name: '', vegetarian: false },
      ],
    });
    expect(errors['guests.0.diet_notes']).toMatch(/required/);
    expect(errors['guests.1.guest_name']).toMatch(/required/);
    expect(errors['guests.1.diet_notes']).toBeUndefined();
  });

  it('enforces repeat limits', () => {
    const errors = validateForm(form, { email: 'a@b.co', attending: 'yes', guests: [] });
    expect(errors['guests.root']).toMatch(/at least 1 guest/);
  });

  it('rejects values outside the options', () => {
    const errors = validateForm(form, { email: 'a@b.co', attending: 'maybe' }, { pageIds: ['p1'] });
    expect(errors.attending).toMatch(/options/);
  });
});

describe('sanitizeValues', () => {
  it('drops hidden and unknown fields', () => {
    const clean = sanitizeValues(form, { email: ' a@b.co ', attending: 'no', reason: 'busy', hacker: 1, guests: [{ guest_name: 'x' }] });
    expect(clean).toEqual({ email: 'a@b.co', attending: 'no', reason: 'busy' });
  });
});

describe('schema', () => {
  it('rejects duplicate keys', () => {
    const dup = structuredClone(form);
    dup.pages[0].sections[0].fields[1].name = 'email';
    expect(formInputSchema.safeParse(dup).success).toBe(false);
  });
});
