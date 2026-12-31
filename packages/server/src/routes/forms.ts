import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { parseFormInput, sanitizeValues, validateForm, type FormInput, type FormValues } from '@formsmith/shared';
import type { Repository } from '../db/repository';
import { HttpError } from '../middleware/errors';

export function formsRouter(repo: Repository) {
  const router = Router();

  const requireForm = async (id: string) => {
    const form = await repo.getForm(id);
    if (!form) throw new HttpError(404, 'Form not found');
    return form;
  };

  router.get('/', async (_req, res) => {
    res.json(await repo.listForms());
  });

  router.post('/', async (req, res) => {
    const form = await repo.createForm(parseFormInput(req.body));
    res.status(201).json(form);
  });

  router.get('/:id', async (req, res) => {
    res.json(await requireForm(req.params.id));
  });

  router.put('/:id', async (req, res) => {
    const form = await repo.updateForm(req.params.id, parseFormInput(req.body));
    if (!form) throw new HttpError(404, 'Form not found');
    res.json(form);
  });

  router.delete('/:id', async (req, res) => {
    if (!(await repo.deleteForm(req.params.id))) throw new HttpError(404, 'Form not found');
    res.status(204).end();
  });

  router.post('/:id/duplicate', async (req, res) => {
    const source = await requireForm(req.params.id);
    const input: FormInput = {
      title: `${source.title} (copy)`.slice(0, 200),
      description: source.description,
      status: 'draft',
      pages: source.pages,
      settings: source.settings,
    };
    res.status(201).json(await repo.createForm(input));
  });

  router.get('/:id/submissions', async (req, res) => {
    await requireForm(req.params.id);
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    res.json(await repo.listSubmissions(req.params.id, page, limit));
  });

  const submitLimiter = rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false });

  router.post('/:id/submissions', submitLimiter, async (req, res) => {
    const form = await requireForm(String(req.params.id));
    if (form.status !== 'published') throw new HttpError(403, 'This form is not accepting responses yet');
    const values = (req.body?.data ?? {}) as FormValues;
    if (typeof values !== 'object' || Array.isArray(values)) throw new HttpError(400, 'Expected { data: {...} }');

    const errors = validateForm(form, values);
    if (Object.keys(errors).length) throw new HttpError(422, 'Some answers need attention', errors);

    const submission = await repo.createSubmission(form, sanitizeValues(form, values), {
      userAgent: req.get('user-agent')?.slice(0, 300),
    });
    res.status(201).json(submission);
  });

  return router;
}
