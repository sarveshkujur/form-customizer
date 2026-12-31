import type { FieldErrors, Resolver } from 'react-hook-form';
import { validateForm, type FormDefinition, type FormInput, type FormValues, type ValidationErrors } from '@formsmith/shared';

/** Flat `{ "guests.0.name": "msg" }` → nested react-hook-form errors. */
export function toFieldErrors(flat: ValidationErrors): FieldErrors<FormValues> {
  const out: Record<string, unknown> = {};
  for (const [path, message] of Object.entries(flat)) {
    const keys = path.split('.');
    let cur = out;
    keys.forEach((k, i) => {
      if (i === keys.length - 1) cur[k] = { type: 'validate', message };
      else cur = (cur[k] ??= {}) as Record<string, unknown>;
    });
  }
  return out as FieldErrors<FormValues>;
}

/**
 * Uses the same validator as the server, so client and server never disagree.
 * react-hook-form only surfaces errors for the fields it is validating (the current step on "Next").
 */
export function createResolver(form: Pick<FormDefinition, 'pages'> | FormInput): Resolver<FormValues> {
  return (values) => {
    const errors = validateForm(form, values);
    return Object.keys(errors).length ? { values: {}, errors: toFieldErrors(errors) } : { values, errors: {} };
  };
}
