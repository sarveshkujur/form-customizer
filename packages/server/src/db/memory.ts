import { randomBytes } from 'node:crypto';
import type { FormDefinition, Submission } from '@formsmith/shared';
import { formStats, toSummary, type Repository } from './repository';

/** Zero-config store for local development and tests. Data is lost on restart. */
export function createMemoryRepository(): Repository {
  const forms = new Map<string, FormDefinition>();
  const submissions = new Map<string, Submission[]>();
  const newId = () => randomBytes(12).toString('hex');
  const now = () => new Date().toISOString();
  const clone = <T>(v: T): T => structuredClone(v);

  return {
    kind: 'memory',

    async listForms() {
      return [...forms.values()]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map((f) => toSummary(f, formStats(f), submissions.get(f.id)?.length ?? 0));
    },

    async getForm(id) {
      const f = forms.get(id);
      return f ? clone(f) : null;
    },

    async createForm(input) {
      const ts = now();
      const form: FormDefinition = { ...clone(input), id: newId(), version: 1, createdAt: ts, updatedAt: ts };
      forms.set(form.id, form);
      return clone(form);
    },

    async updateForm(id, input) {
      const existing = forms.get(id);
      if (!existing) return null;
      const form: FormDefinition = { ...existing, ...clone(input), version: existing.version + 1, updatedAt: now() };
      forms.set(id, form);
      return clone(form);
    },

    async deleteForm(id) {
      submissions.delete(id);
      return forms.delete(id);
    },

    async createSubmission(form, data) {
      const sub: Submission = { id: newId(), formId: form.id, formVersion: form.version, data: clone(data), createdAt: now() };
      const list = submissions.get(form.id) ?? [];
      list.unshift(sub);
      submissions.set(form.id, list);
      return clone(sub);
    },

    async listSubmissions(formId, page, limit) {
      const list = submissions.get(formId) ?? [];
      return { items: clone(list.slice((page - 1) * limit, page * limit)), total: list.length, page, limit };
    },

    async close() {},
  };
}
