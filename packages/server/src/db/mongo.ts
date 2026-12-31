import mongoose, { Schema, Types, type InferSchemaType } from 'mongoose';
import type { FormDefinition, FormInput, FormValues, Submission } from '@formsmith/shared';
import { formStats, toSummary, type Repository, type SubmissionMeta } from './repository';

const formSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    status: { type: String, enum: ['draft', 'published'], default: 'draft', index: true },
    pages: { type: [Schema.Types.Mixed], default: [] },
    settings: { type: Schema.Types.Mixed, required: true },
    version: { type: Number, default: 1 },
    stats: {
      pageCount: { type: Number, default: 0 },
      fieldCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true, minimize: false },
);
formSchema.index({ updatedAt: -1 });

const submissionSchema = new Schema(
  {
    formId: { type: Schema.Types.ObjectId, ref: 'Form', required: true },
    formVersion: { type: Number, required: true },
    data: { type: Schema.Types.Mixed, required: true },
    meta: { userAgent: String },
  },
  { timestamps: { createdAt: true, updatedAt: false }, minimize: false },
);
submissionSchema.index({ formId: 1, createdAt: -1 });

type FormDoc = InferSchemaType<typeof formSchema> & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };
type SubmissionDoc = InferSchemaType<typeof submissionSchema> & { _id: Types.ObjectId; createdAt: Date };

const FormModel = mongoose.models.Form ?? mongoose.model('Form', formSchema);
const SubmissionModel = mongoose.models.Submission ?? mongoose.model('Submission', submissionSchema);

function toForm(doc: FormDoc): FormDefinition {
  return {
    id: doc._id.toString(),
    title: doc.title,
    description: doc.description ?? '',
    status: doc.status as FormDefinition['status'],
    pages: doc.pages as FormDefinition['pages'],
    settings: doc.settings as FormDefinition['settings'],
    version: doc.version ?? 1,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function toSubmission(doc: SubmissionDoc): Submission {
  return {
    id: doc._id.toString(),
    formId: doc.formId.toString(),
    formVersion: doc.formVersion,
    data: doc.data as FormValues,
    createdAt: doc.createdAt.toISOString(),
  };
}

const validId = (id: string) => Types.ObjectId.isValid(id) && String(new Types.ObjectId(id)) === id;

export async function createMongoRepository(uri: string, dbName: string): Promise<Repository> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10_000 });
  await Promise.all([FormModel.syncIndexes(), SubmissionModel.syncIndexes()]);

  return {
    kind: 'mongo',

    async listForms() {
      const [docs, counts] = await Promise.all([
        FormModel.find({}, { pages: 0 }).sort({ updatedAt: -1 }).lean<FormDoc[]>(),
        SubmissionModel.aggregate<{ _id: Types.ObjectId; count: number }>([{ $group: { _id: '$formId', count: { $sum: 1 } } }]),
      ]);
      const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
      return docs.map((doc) => {
        const form = toForm({ ...doc, pages: [] });
        return toSummary(
          form,
          { pageCount: doc.stats?.pageCount ?? 0, fieldCount: doc.stats?.fieldCount ?? 0 },
          countMap.get(form.id) ?? 0,
        );
      });
    },

    async getForm(id) {
      if (!validId(id)) return null;
      const doc = await FormModel.findById(id).lean<FormDoc>();
      return doc ? toForm(doc) : null;
    },

    async createForm(input: FormInput) {
      const doc = await FormModel.create({ ...input, stats: formStats(input), version: 1 });
      return toForm(doc.toObject() as FormDoc);
    },

    async updateForm(id, input) {
      if (!validId(id)) return null;
      const doc = await FormModel.findByIdAndUpdate(
        id,
        { $set: { ...input, stats: formStats(input) }, $inc: { version: 1 } },
        { returnDocument: 'after', runValidators: true },
      ).lean<FormDoc>();
      return doc ? toForm(doc) : null;
    },

    async deleteForm(id) {
      if (!validId(id)) return false;
      const res = await FormModel.deleteOne({ _id: id });
      if (res.deletedCount) await SubmissionModel.deleteMany({ formId: id });
      return res.deletedCount > 0;
    },

    async createSubmission(form, data, meta: SubmissionMeta) {
      const doc = await SubmissionModel.create({ formId: form.id, formVersion: form.version, data, meta });
      return toSubmission(doc.toObject() as SubmissionDoc);
    },

    async listSubmissions(formId, page, limit) {
      if (!validId(formId)) return { items: [], total: 0, page, limit };
      const filter = { formId: new Types.ObjectId(formId) };
      const [docs, total] = await Promise.all([
        SubmissionModel.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean<SubmissionDoc[]>(),
        SubmissionModel.countDocuments(filter),
      ]);
      return { items: docs.map(toSubmission), total, page, limit };
    },

    async close() {
      await mongoose.disconnect();
    },
  };
}
