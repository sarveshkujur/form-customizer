import type { FormDefinition, FormInput, FormSummary, FormValues, Paginated, Submission } from '@formsmith/shared';

const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Is the API running?');
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.error ?? res.statusText, body.details);
  return body as T;
}

export function toInput(form: FormDefinition | FormInput): FormInput {
  const { title, description, status, pages, settings } = form;
  return { title, description, status, pages, settings };
}

export const api = {
  listForms: () => request<FormSummary[]>('/forms'),
  getForm: (id: string) => request<FormDefinition>(`/forms/${id}`),
  createForm: (input: FormInput) => request<FormDefinition>('/forms', { method: 'POST', body: JSON.stringify(input) }),
  updateForm: (id: string, input: FormInput) =>
    request<FormDefinition>(`/forms/${id}`, { method: 'PUT', body: JSON.stringify(toInput(input)) }),
  deleteForm: (id: string) => request<void>(`/forms/${id}`, { method: 'DELETE' }),
  duplicateForm: (id: string) => request<FormDefinition>(`/forms/${id}/duplicate`, { method: 'POST' }),
  submit: (id: string, data: FormValues) =>
    request<Submission>(`/forms/${id}/submissions`, { method: 'POST', body: JSON.stringify({ data }) }),
  listSubmissions: (id: string, page = 1, limit = 25) =>
    request<Paginated<Submission>>(`/forms/${id}/submissions?page=${page}&limit=${limit}`),
};
