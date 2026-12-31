import {
  countInputFields,
  type FormDefinition,
  type FormInput,
  type FormSummary,
  type FormValues,
  type Paginated,
  type Submission,
} from '@formsmith/shared';

export interface Repository {
  readonly kind: 'mongo' | 'memory';
  listForms(): Promise<FormSummary[]>;
  getForm(id: string): Promise<FormDefinition | null>;
  createForm(input: FormInput): Promise<FormDefinition>;
  updateForm(id: string, input: FormInput): Promise<FormDefinition | null>;
  deleteForm(id: string): Promise<boolean>;
  createSubmission(form: FormDefinition, data: FormValues, meta: SubmissionMeta): Promise<Submission>;
  listSubmissions(formId: string, page: number, limit: number): Promise<Paginated<Submission>>;
  close(): Promise<void>;
}

export interface SubmissionMeta {
  userAgent?: string;
}

/** Denormalised numbers stored with each form so the dashboard list stays cheap. */
export function formStats(input: FormInput) {
  return { pageCount: input.pages.length, fieldCount: countInputFields(input) };
}

export function toSummary(
  form: Pick<FormDefinition, 'id' | 'title' | 'description' | 'status' | 'settings' | 'createdAt' | 'updatedAt'>,
  stats: { pageCount: number; fieldCount: number },
  submissionCount: number,
): FormSummary {
  return {
    id: form.id,
    title: form.title,
    description: form.description,
    status: form.status,
    layout: form.settings.layout,
    primaryColor: form.settings.theme.primaryColor,
    pageCount: stats.pageCount,
    fieldCount: stats.fieldCount,
    submissionCount,
    createdAt: form.createdAt,
    updatedAt: form.updatedAt,
  };
}
