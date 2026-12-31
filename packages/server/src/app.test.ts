import request from 'supertest';
import { describe, expect, it } from 'vitest';
import type { FormInput } from '@formsmith/shared';
import { createApp } from './app';
import { createMemoryRepository } from './db/memory';

const input: FormInput = {
  title: 'Contact',
  description: 'Say hi',
  status: 'draft',
  settings: {
    layout: 'single',
    submitLabel: 'Send',
    successTitle: 'Thanks!',
    successMessage: 'We will be in touch.',
    showProgress: true,
    stepper: 'steps',
    theme: { primaryColor: '#6750f8', radius: 12, inputVariant: 'outlined', background: 'mesh' },
  },
  pages: [
    {
      id: 'p1',
      title: 'Page 1',
      sections: [
        {
          id: 's1',
          title: 'Details',
          name: 'details',
          fields: [
            { id: 'f1', type: 'text', name: 'name', label: 'Name', width: 6, validation: { required: true }, props: {} },
            { id: 'f2', type: 'email', name: 'email', label: 'Email', width: 6, validation: { required: true }, props: {} },
            { id: 'f3', type: 'number', name: 'age', label: 'Age', width: 6, validation: { min: 18 }, props: {} },
          ],
        },
      ],
    },
  ],
};

describe('forms API', () => {
  const app = createApp(createMemoryRepository(), { clientDist: '/nonexistent' });

  it('runs the full lifecycle', async () => {
    const created = await request(app).post('/api/forms').send(input).expect(201);
    const id = created.body.id as string;
    expect(created.body.version).toBe(1);

    const list = await request(app).get('/api/forms').expect(200);
    expect(list.body[0]).toMatchObject({ id, fieldCount: 3, pageCount: 1, submissionCount: 0, layout: 'single' });

    // Drafts don't accept responses
    await request(app).post(`/api/forms/${id}/submissions`).send({ data: {} }).expect(403);

    const updated = await request(app)
      .put(`/api/forms/${id}`)
      .send({ ...input, status: 'published' })
      .expect(200);
    expect(updated.body.version).toBe(2);

    const bad = await request(app)
      .post(`/api/forms/${id}/submissions`)
      .send({ data: { email: 'x', age: '3' } })
      .expect(422);
    expect(bad.body.details).toMatchObject({ name: expect.any(String), email: expect.any(String), age: expect.any(String) });

    const ok = await request(app)
      .post(`/api/forms/${id}/submissions`)
      .send({ data: { name: 'Asha', email: 'asha@example.com', age: '30', extra: 'ignored' } })
      .expect(201);
    expect(ok.body.data).toEqual({ name: 'Asha', email: 'asha@example.com', age: 30 });

    const subs = await request(app).get(`/api/forms/${id}/submissions`).expect(200);
    expect(subs.body.total).toBe(1);

    const copy = await request(app).post(`/api/forms/${id}/duplicate`).expect(201);
    expect(copy.body.title).toBe('Contact (copy)');
    expect(copy.body.status).toBe('draft');

    await request(app).delete(`/api/forms/${id}`).expect(204);
    await request(app).get(`/api/forms/${id}`).expect(404);
  });

  it('rejects invalid definitions', async () => {
    const res = await request(app)
      .post('/api/forms')
      .send({ ...input, title: '' })
      .expect(400);
    expect(res.body.error).toBe('Invalid form definition');
  });

  it('returns JSON 404 for unknown API routes', async () => {
    await request(app).get('/api/nope').expect(404);
  });
});
