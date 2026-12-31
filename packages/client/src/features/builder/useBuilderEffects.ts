import { useCallback, useEffect, useRef } from 'react';
import { api, ApiError } from '../../api/client';
import { useBuilder } from './store';

/** Debounced autosave. Returns `saveNow` for Ctrl+S / publish. */
export function useAutosave(delay = 900) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const inFlight = useRef<Promise<void> | null>(null);

  const saveNow = useCallback(async (): Promise<boolean> => {
    clearTimeout(timer.current);
    if (inFlight.current) await inFlight.current;
    const { form, revision, savedRevision, markSaving, markSaved, markError } = useBuilder.getState();
    if (!form || revision === savedRevision) return true;
    markSaving();
    let ok = true;
    const run = api
      .updateForm(form.id, form)
      .then((saved) => markSaved(revision, saved.version, saved.updatedAt))
      .catch((err: unknown) => {
        ok = false;
        const details =
          err instanceof ApiError && Array.isArray(err.details) ? `: ${(err.details as { message: string }[])[0]?.message}` : '';
        markError(err instanceof Error ? `${err.message}${details}` : 'Save failed');
      });
    inFlight.current = run;
    await run;
    inFlight.current = null;
    return ok;
  }, []);

  useEffect(() => {
    const unsub = useBuilder.subscribe((s, prev) => {
      if (s.revision !== prev.revision && s.revision !== s.savedRevision) {
        clearTimeout(timer.current);
        timer.current = setTimeout(() => void saveNow(), delay);
      }
    });
    const beforeUnload = (e: BeforeUnloadEvent) => {
      const { revision, savedRevision } = useBuilder.getState();
      if (revision !== savedRevision) e.preventDefault();
    };
    window.addEventListener('beforeunload', beforeUnload);
    return () => {
      unsub();
      window.removeEventListener('beforeunload', beforeUnload);
      // Flush pending edits when leaving the builder.
      if (timer.current) {
        clearTimeout(timer.current);
        void saveNow();
      }
    };
  }, [delay, saveNow]);

  return saveNow;
}

const isTyping = (el: EventTarget | null) => {
  const node = el as HTMLElement | null;
  return !!node && (node.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName) || node.getAttribute('role') === 'combobox');
};

export function useBuilderShortcuts(saveNow: () => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const s = useBuilder.getState();
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 's') {
        e.preventDefault();
        saveNow();
        return;
      }
      if (mod && key === 'p') {
        e.preventDefault();
        s.setMode(s.mode === 'design' ? 'preview' : 'design');
        return;
      }
      if (isTyping(e.target) || s.mode !== 'design') return;

      if (mod && key === 'z') {
        e.preventDefault();
        if (e.shiftKey) s.redo();
        else s.undo();
      } else if (mod && key === 'y') {
        e.preventDefault();
        s.redo();
      } else if (mod && key === 'd') {
        e.preventDefault();
        if (s.selection.kind === 'field') s.duplicateField(s.selection.id);
        if (s.selection.kind === 'section') s.duplicateSection(s.selection.id);
      } else if (key === 'delete' || key === 'backspace') {
        if (s.selection.kind === 'field') s.removeField(s.selection.id);
        else if (s.selection.kind === 'section') s.removeSection(s.selection.id);
        else return;
        e.preventDefault();
      } else if (key === 'escape') {
        s.select({ kind: 'form' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [saveNow]);
}
