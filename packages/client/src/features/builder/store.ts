import { current, produce, type Draft } from 'immer';
import { create } from 'zustand';
import {
  collectNames,
  slugify,
  uniqueName,
  type FieldType,
  type FormDefinition,
  type FormField,
  type FormPage,
  type FormSection,
} from '@formsmith/shared';
import { cloneField, cloneSection, createField, createPage, createSection } from '../../lib/factory';

export type Selection = { kind: 'form'; id?: undefined } | { kind: 'page' | 'section' | 'field'; id: string };
export type SaveState = 'idle' | 'saving' | 'saved' | 'error';
export type Device = 'desktop' | 'tablet' | 'mobile';

interface BuilderState {
  form: FormDefinition | null;
  selection: Selection;
  activePageId: string | null;
  past: FormDefinition[];
  future: FormDefinition[];
  /** Increments on every change; autosave compares it with `savedRevision`. */
  revision: number;
  savedRevision: number;
  saveState: SaveState;
  saveError?: string;
  mode: 'design' | 'preview';
  device: Device;
  lastKey?: string;
  lastAt: number;
}

type Recipe<T> = (draft: Draft<T>) => void;

interface BuilderActions {
  load(form: FormDefinition): void;
  /** Applies an immutable update and records history. Updates with the same `key` within 1s are merged into one undo step. */
  update(recipe: Recipe<FormDefinition>, key?: string): void;
  undo(): void;
  redo(): void;
  select(selection: Selection): void;
  setActivePage(id: string): void;
  setMode(mode: BuilderState['mode']): void;
  setDevice(device: Device): void;

  addField(type: FieldType, target?: { sectionId: string; index?: number }): string | undefined;
  updateField(id: string, recipe: Recipe<FormField>, key?: string): void;
  setFieldLabel(id: string, label: string): void;
  removeField(id: string): void;
  duplicateField(id: string): void;
  moveField(id: string, toSectionId: string, toIndex: number, key?: string): void;

  addSection(pageId?: string, index?: number): string | undefined;
  updateSection(id: string, recipe: Recipe<FormSection>, key?: string): void;
  removeSection(id: string): void;
  duplicateSection(id: string): void;
  moveSection(id: string, toIndex: number): void;

  addPage(): void;
  updatePage(id: string, recipe: Recipe<FormPage>, key?: string): void;
  removePage(id: string): void;
  duplicatePage(id: string): void;
  movePage(id: string, delta: -1 | 1): void;

  markSaving(): void;
  markSaved(revision: number, version: number, updatedAt: string): void;
  markError(message: string): void;
}

export type BuilderStore = BuilderState & BuilderActions;

// ── lookups (work on plain objects and immer drafts alike) ────────────────────

export function locateField(form: { pages: FormPage[] }, id: string) {
  for (const page of form.pages)
    for (const section of page.sections) {
      const index = section.fields.findIndex((f) => f.id === id);
      if (index !== -1) return { page, section, index, field: section.fields[index] };
    }
  return null;
}

export function locateSection(form: { pages: FormPage[] }, id: string) {
  for (const page of form.pages) {
    const index = page.sections.findIndex((s) => s.id === id);
    if (index !== -1) return { page, index, section: page.sections[index] };
  }
  return null;
}

/** Removes condition rules pointing at deleted fields. */
function stripRefs(form: Draft<FormDefinition>, removed: Set<string>) {
  const clean = (target: { condition?: FormField['condition'] }) => {
    if (!target.condition) return;
    target.condition.rules = target.condition.rules.filter((r) => !removed.has(r.fieldId));
    if (!target.condition.rules.length) delete target.condition;
  };
  for (const page of form.pages)
    for (const section of page.sections) {
      clean(section);
      section.fields.forEach(clean);
    }
}

const isAutoName = (name: string, fromLabel: string) => {
  const slug = slugify(fromLabel);
  return name === slug || new RegExp(`^${slug}_\\d+$`).test(name);
};

const exists = (form: FormDefinition, sel: Selection) => {
  if (sel.kind === 'form') return true;
  if (sel.kind === 'field') return !!locateField(form, sel.id);
  if (sel.kind === 'section') return !!locateSection(form, sel.id);
  return form.pages.some((p) => p.id === sel.id);
};

export const useBuilder = create<BuilderStore>()((set, get) => {
  /** Shorthand for `update` that also returns a value computed inside the recipe. */
  const mutate = <T>(fn: (draft: Draft<FormDefinition>) => T, key?: string): T | undefined => {
    let out: T | undefined;
    get().update((d) => {
      out = fn(d);
    }, key);
    return out;
  };

  const restore = (form: FormDefinition, patch: Partial<BuilderState>) => {
    const { selection, activePageId } = get();
    set({
      ...patch,
      form,
      revision: get().revision + 1,
      lastKey: undefined,
      selection: exists(form, selection) ? selection : { kind: 'form' },
      activePageId: form.pages.some((p) => p.id === activePageId) ? activePageId : (form.pages[0]?.id ?? null),
    });
  };

  return {
    form: null,
    selection: { kind: 'form' },
    activePageId: null,
    past: [],
    future: [],
    revision: 0,
    savedRevision: 0,
    saveState: 'idle',
    mode: 'design',
    device: 'desktop',
    lastAt: 0,

    load(form) {
      set({
        form,
        selection: { kind: 'form' },
        activePageId: form.pages[0]?.id ?? null,
        past: [],
        future: [],
        revision: 0,
        savedRevision: 0,
        saveState: 'saved',
        saveError: undefined,
        mode: 'design',
        lastKey: undefined,
      });
    },

    update(recipe, key) {
      const { form, lastKey, lastAt } = get();
      if (!form) return;
      const next = produce(form, recipe);
      if (next === form) return;
      const now = Date.now();
      const merge = !!key && key === lastKey && (key.startsWith('drag:') || now - lastAt < 1000);
      set((s) => ({
        form: next,
        past: merge ? s.past : [...s.past.slice(-99), form],
        future: [],
        revision: s.revision + 1,
        lastKey: key,
        lastAt: now,
      }));
    },

    undo() {
      const { past, form, future } = get();
      if (!past.length || !form) return;
      restore(past[past.length - 1], { past: past.slice(0, -1), future: [form, ...future] });
    },

    redo() {
      const { past, form, future } = get();
      if (!future.length || !form) return;
      restore(future[0], { past: [...past, form], future: future.slice(1) });
    },

    select(selection) {
      const { form } = get();
      if (form && selection.kind !== 'form') {
        // Selecting something on another step switches to that step.
        const pageId =
          selection.kind === 'page'
            ? selection.id
            : selection.kind === 'section'
              ? locateSection(form, selection.id)?.page.id
              : locateField(form, selection.id)?.page.id;
        if (pageId && pageId !== get().activePageId) set({ activePageId: pageId });
      }
      set({ selection });
    },
    setActivePage: (id) => set({ activePageId: id }),
    setMode: (mode) => set({ mode }),
    setDevice: (device) => set({ device }),

    // ── fields ──────────────────────────────────────────────────────────────

    addField(type, target) {
      const { form, selection, activePageId } = get();
      if (!form) return;
      const id = mutate((d) => {
        let section: Draft<FormSection> | undefined;
        let index: number | undefined = target?.index;
        if (target) section = locateSection(d, target.sectionId)?.section;
        else if (selection.kind === 'field') {
          const loc = locateField(d, selection.id);
          section = loc?.section;
          if (loc) index = loc.index + 1;
        } else if (selection.kind === 'section') section = locateSection(d, selection.id)?.section;
        if (!section) {
          const page = d.pages.find((p) => p.id === activePageId) ?? d.pages[0];
          section = page.sections[page.sections.length - 1];
          if (!section) {
            page.sections.push(createSection('Untitled section', collectNames(d)));
            section = page.sections[0];
          }
        }
        const field = createField(type, collectNames(d));
        section.fields.splice(index ?? section.fields.length, 0, field);
        return field.id;
      });
      if (id) set({ selection: { kind: 'field', id } });
      return id;
    },

    updateField(id, recipe, key) {
      mutate(
        (d) => {
          const loc = locateField(d, id);
          if (loc) recipe(loc.field);
        },
        key ?? `field:${id}`,
      );
    },

    setFieldLabel(id, label) {
      mutate((d) => {
        const loc = locateField(d, id);
        if (!loc) return;
        const field = loc.field;
        if (isAutoName(field.name, field.label) && label.trim()) {
          field.name = uniqueName(slugify(label), collectNames(d, id));
        }
        field.label = label;
      }, `field:${id}:label`);
    },

    removeField(id) {
      const sectionId = mutate((d) => {
        const loc = locateField(d, id);
        if (!loc) return;
        loc.section.fields.splice(loc.index, 1);
        stripRefs(d, new Set([id]));
        return loc.section.id;
      });
      if (sectionId) set({ selection: { kind: 'section', id: sectionId } });
    },

    duplicateField(id) {
      const newId = mutate((d) => {
        const loc = locateField(d, id);
        if (!loc) return;
        const copy = cloneField(current(loc.field) as FormField, collectNames(d));
        copy.label = `${loc.field.label} (copy)`;
        loc.section.fields.splice(loc.index + 1, 0, copy);
        return copy.id;
      });
      if (newId) set({ selection: { kind: 'field', id: newId } });
    },

    moveField(id, toSectionId, toIndex, key) {
      mutate((d) => {
        const from = locateField(d, id);
        const to = locateSection(d, toSectionId);
        if (!from || !to) return;
        if (from.section.id === toSectionId && from.index === toIndex) return;
        const [field] = from.section.fields.splice(from.index, 1);
        to.section.fields.splice(Math.min(toIndex, to.section.fields.length), 0, field);
      }, key);
    },

    // ── sections ────────────────────────────────────────────────────────────

    addSection(pageId, index) {
      const id = mutate((d) => {
        const page = d.pages.find((p) => p.id === (pageId ?? get().activePageId)) ?? d.pages[0];
        const section = createSection('Untitled section', collectNames(d));
        page.sections.splice(index ?? page.sections.length, 0, section);
        return section.id;
      });
      if (id) set({ selection: { kind: 'section', id } });
      return id;
    },

    updateSection(id, recipe, key) {
      mutate(
        (d) => {
          const loc = locateSection(d, id);
          if (loc) recipe(loc.section);
        },
        key ?? `section:${id}`,
      );
    },

    removeSection(id) {
      mutate((d) => {
        const loc = locateSection(d, id);
        if (!loc) return;
        const [removed] = loc.page.sections.splice(loc.index, 1);
        stripRefs(d, new Set(removed.fields.map((f) => f.id)));
      });
      set({ selection: { kind: 'form' } });
    },

    duplicateSection(id) {
      const newId = mutate((d) => {
        const loc = locateSection(d, id);
        if (!loc) return;
        const copy = cloneSection(current(loc.section) as FormSection, collectNames(d));
        loc.page.sections.splice(loc.index + 1, 0, copy);
        return copy.id;
      });
      if (newId) set({ selection: { kind: 'section', id: newId } });
    },

    moveSection(id, toIndex) {
      mutate((d) => {
        const loc = locateSection(d, id);
        if (!loc || loc.index === toIndex) return;
        const [s] = loc.page.sections.splice(loc.index, 1);
        loc.page.sections.splice(toIndex, 0, s);
      });
    },

    // ── pages ───────────────────────────────────────────────────────────────

    addPage() {
      const id = mutate((d) => {
        const page = createPage(`Step ${d.pages.length + 1}`, [createSection('Untitled section', collectNames(d))]);
        d.pages.push(page);
        return page.id;
      });
      if (id) set({ activePageId: id, selection: { kind: 'page', id } });
    },

    updatePage(id, recipe, key) {
      mutate(
        (d) => {
          const page = d.pages.find((p) => p.id === id);
          if (page) recipe(page);
        },
        key ?? `page:${id}`,
      );
    },

    removePage(id) {
      const { form } = get();
      if (!form || form.pages.length <= 1) return;
      const idx = form.pages.findIndex((p) => p.id === id);
      mutate((d) => {
        const i = d.pages.findIndex((p) => p.id === id);
        if (i === -1) return;
        const [removed] = d.pages.splice(i, 1);
        stripRefs(d, new Set(removed.sections.flatMap((s) => s.fields.map((f) => f.id))));
      });
      const pages = get().form!.pages;
      set({ activePageId: pages[Math.max(0, idx - 1)].id, selection: { kind: 'form' } });
    },

    duplicatePage(id) {
      const newId = mutate((d) => {
        const i = d.pages.findIndex((p) => p.id === id);
        if (i === -1) return;
        const src = current(d.pages[i]) as FormPage;
        const taken = collectNames(d);
        const sections = src.sections.map((s) => ({ ...cloneSection(s, taken), title: s.title }));
        const page = createPage(`${src.title} (copy)`, sections);
        page.description = src.description;
        d.pages.splice(i + 1, 0, page);
        return page.id;
      });
      if (newId) set({ activePageId: newId, selection: { kind: 'page', id: newId } });
    },

    movePage(id, delta) {
      mutate((d) => {
        const i = d.pages.findIndex((p) => p.id === id);
        const j = i + delta;
        if (i === -1 || j < 0 || j >= d.pages.length) return;
        const [p] = d.pages.splice(i, 1);
        d.pages.splice(j, 0, p);
      });
    },

    // ── persistence status ──────────────────────────────────────────────────

    markSaving: () => set({ saveState: 'saving', saveError: undefined }),
    markSaved(revision, version, updatedAt) {
      set((s) => ({
        savedRevision: Math.max(s.savedRevision, revision),
        saveState: revision >= s.revision ? 'saved' : 'saving',
        // Keep server metadata in sync without touching the content being edited.
        form: s.form ? { ...s.form, version, updatedAt } : s.form,
      }));
    },
    markError: (message) => set({ saveState: 'error', saveError: message }),
  };
});

export const selectIsSelected = (id: string) => (s: BuilderStore) => s.selection.kind !== 'form' && s.selection.id === id;
