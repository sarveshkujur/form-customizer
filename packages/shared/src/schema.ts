import { z } from 'zod';
import { CONDITION_OPERATORS, FIELD_TYPES, FIELD_WIDTHS, type FormInput } from './types';

const id = z.string().min(1).max(64);
const shortText = z.string().max(300);
const longText = z.string().max(5000);
const key = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z_][A-Za-z0-9_]*$/, 'Keys may contain letters, numbers and underscores');

const conditionSchema = z.object({
  action: z.enum(['show', 'hide']),
  match: z.enum(['all', 'any']),
  rules: z
    .array(
      z.object({
        id,
        fieldId: z.string().max(64),
        operator: z.enum(CONDITION_OPERATORS),
        value: z.string().max(500).optional(),
      }),
    )
    .max(20),
});

const fieldValueSchema = z.union([z.string().max(5000), z.number(), z.boolean(), z.null(), z.array(z.string().max(500)).max(200)]);

const fieldSchema = z.object({
  id,
  type: z.enum(FIELD_TYPES),
  name: key,
  label: shortText,
  placeholder: shortText.optional(),
  helpText: z.string().max(1000).optional(),
  defaultValue: fieldValueSchema.optional(),
  width: z.number().refine((w) => (FIELD_WIDTHS as readonly number[]).includes(w), 'Invalid width'),
  options: z
    .array(z.object({ id, label: shortText, value: z.string().max(300) }))
    .max(500)
    .optional(),
  validation: z
    .object({
      required: z.boolean().optional(),
      minLength: z.number().int().nonnegative().optional(),
      maxLength: z.number().int().positive().optional(),
      min: z.number().optional(),
      max: z.number().optional(),
      pattern: z.string().max(500).optional(),
      patternMessage: shortText.optional(),
      minSelected: z.number().int().nonnegative().optional(),
      maxSelected: z.number().int().positive().optional(),
      maxFileSizeMb: z.number().positive().optional(),
      maxFiles: z.number().int().positive().optional(),
      minDate: z.string().max(30).optional(),
      maxDate: z.string().max(30).optional(),
    })
    .default({}),
  props: z
    .object({
      rows: z.number().int().min(1).max(30).optional(),
      step: z.number().positive().optional(),
      sliderMin: z.number().optional(),
      sliderMax: z.number().optional(),
      maxRating: z.number().int().min(1).max(10).optional(),
      accept: z.string().max(300).optional(),
      multipleFiles: z.boolean().optional(),
      content: longText.optional(),
      level: z.enum(['h4', 'h5', 'h6']).optional(),
      direction: z.enum(['vertical', 'horizontal']).optional(),
      prefix: z.string().max(20).optional(),
      suffix: z.string().max(20).optional(),
    })
    .default({}),
  condition: conditionSchema.optional(),
});

const sectionSchema = z.object({
  id,
  title: shortText,
  description: z.string().max(1000).optional(),
  name: key,
  fields: z.array(fieldSchema).max(300),
  repeat: z
    .object({
      enabled: z.boolean(),
      minItems: z.number().int().min(0).max(100),
      maxItems: z.number().int().min(1).max(100),
      addLabel: shortText,
      itemLabel: shortText,
    })
    .optional(),
  condition: conditionSchema.optional(),
});

const pageSchema = z.object({
  id,
  title: shortText,
  description: z.string().max(1000).optional(),
  sections: z.array(sectionSchema).max(100),
});

const settingsSchema = z.object({
  layout: z.enum(['single', 'multistep']),
  submitLabel: z.string().max(60),
  successTitle: shortText,
  successMessage: z.string().max(1000),
  showProgress: z.boolean(),
  stepper: z.enum(['steps', 'progress']),
  theme: z.object({
    primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
    radius: z.number().min(0).max(32),
    inputVariant: z.enum(['outlined', 'filled', 'standard']),
    background: z.enum(['plain', 'gradient', 'mesh']),
  }),
});

export const formInputSchema = z
  .object({
    title: z.string().trim().min(1, 'Title is required').max(200),
    description: z.string().max(2000).default(''),
    status: z.enum(['draft', 'published']).default('draft'),
    pages: z.array(pageSchema).min(1).max(50),
    settings: settingsSchema,
  })
  .superRefine((form, ctx) => {
    const seen = new Set<string>();
    for (const page of form.pages) {
      for (const section of page.sections) {
        const keys = [...(section.repeat?.enabled ? [section.name] : []), ...section.fields.map((f) => f.name)];
        for (const k of keys) {
          if (seen.has(k)) ctx.addIssue({ code: 'custom', message: `Duplicate field key "${k}"`, path: ['pages'] });
          seen.add(k);
        }
      }
    }
  });

export function parseFormInput(input: unknown): FormInput {
  return formInputSchema.parse(input) as FormInput;
}

export function safeParseFormInput(input: unknown) {
  const result = formInputSchema.safeParse(input);
  return result.success ? ({ success: true, data: result.data as FormInput } as const) : ({ success: false, error: result.error } as const);
}
