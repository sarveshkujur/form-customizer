import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  closestCenter,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import ViewAgenda from '@mui/icons-material/ViewAgenda';
import DragIndicator from '@mui/icons-material/DragIndicator';
import { Box, Paper, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useRef, useState, type ReactNode } from 'react';
import type { FieldType } from '@formsmith/shared';
import { FIELD_REGISTRY } from '../../../lib/fieldRegistry';
import { locateField, locateSection, useBuilder } from '../store';

/** Payloads attached to draggables / droppables. */
export type DragData =
  | { kind: 'palette'; type: FieldType }
  | { kind: 'palette-section' }
  | { kind: 'field'; fieldId: string }
  | { kind: 'section'; sectionId: string; pageId: string }
  | { kind: 'body'; sectionId: string };

export const dndId = {
  palette: (type: FieldType) => `palette:${type}`,
  paletteSection: 'palette:section',
  section: (id: string) => `section:${id}`,
  body: (id: string) => `body:${id}`,
};

const kindOf = (data: unknown) => (data as DragData | undefined)?.kind;

const collisionDetection: CollisionDetection = (args) => {
  const active = args.active.data.current as DragData | undefined;
  if (active?.kind === 'section' || active?.kind === 'palette-section') {
    const pageId = active.kind === 'section' ? active.pageId : useBuilder.getState().activePageId;
    const containers = args.droppableContainers.filter((c) => {
      const d = c.data.current as DragData | undefined;
      return d?.kind === 'section' && d.pageId === pageId;
    });
    return closestCenter({ ...args, droppableContainers: containers });
  }
  const containers = args.droppableContainers.filter((c) => {
    const k = kindOf(c.data.current);
    return k === 'field' || k === 'body';
  });
  const hits = pointerWithin({ ...args, droppableContainers: containers });
  if (hits.length) {
    const fieldHit = hits.find((h) => kindOf(h.data?.droppableContainer?.data.current) === 'field' && h.id !== args.active.id);
    return fieldHit ? [fieldHit] : hits;
  }
  return rectIntersection({ ...args, droppableContainers: containers });
};

/** Where an item dropped "over" a target should land. */
function resolveFieldTarget(event: DragOverEvent | DragEndEvent): { sectionId: string; index: number } | null {
  const { over, active } = event;
  if (!over) return null;
  const form = useBuilder.getState().form!;
  const data = over.data.current as DragData | undefined;
  if (data?.kind === 'body') {
    const loc = locateSection(form, data.sectionId);
    return loc ? { sectionId: data.sectionId, index: loc.section.fields.length } : null;
  }
  if (data?.kind === 'field') {
    const loc = locateField(form, data.fieldId);
    if (!loc) return null;
    const activeRect = active.rect.current.translated;
    const below = activeRect ? activeRect.top + activeRect.height / 2 > over.rect.top + over.rect.height / 2 : false;
    return { sectionId: loc.section.id, index: loc.index + (below ? 1 : 0) };
  }
  return null;
}

function Overlay({ data }: { data: DragData }) {
  let icon: ReactNode;
  let label: string;
  if (data.kind === 'palette') {
    const meta = FIELD_REGISTRY[data.type];
    const Icon = meta.icon;
    icon = <Icon sx={{ color: meta.color, fontSize: 20 }} />;
    label = meta.label;
  } else if (data.kind === 'palette-section' || data.kind === 'section') {
    icon = <ViewAgenda sx={{ fontSize: 20, color: 'info.main' }} />;
    const form = useBuilder.getState().form!;
    label = data.kind === 'section' ? locateSection(form, data.sectionId)?.section.title || 'Section' : 'New section';
  } else if (data.kind === 'field') {
    const field = locateField(useBuilder.getState().form!, data.fieldId)?.field;
    const meta = field ? FIELD_REGISTRY[field.type] : undefined;
    const Icon = meta?.icon ?? DragIndicator;
    icon = <Icon sx={{ color: meta?.color, fontSize: 20 }} />;
    label = field?.label || meta?.label || 'Field';
  } else return null;

  return (
    <Paper
      sx={(t) => ({
        display: 'inline-flex',
        alignItems: 'center',
        gap: 1.25,
        px: 1.75,
        py: 1.25,
        borderRadius: '10px',
        border: `1px solid ${alpha(t.palette.primary.main, 0.5)}`,
        bgcolor: 'background.paper',
        boxShadow: `0 24px 50px -16px ${alpha('#000', 0.5)}, 0 0 0 4px ${alpha(t.palette.primary.main, 0.15)}`,
        cursor: 'grabbing',
        transform: 'rotate(-1.5deg)',
        maxWidth: 320,
      })}
    >
      <DragIndicator sx={{ fontSize: 18, color: 'text.disabled' }} />
      {icon}
      <Typography variant="body2" noWrap sx={{ fontWeight: 600 }}>
        {label}
      </Typography>
    </Paper>
  );
}

export function BuilderDnd({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<DragData | null>(null);
  const dragKey = useRef('');
  const startRevision = useRef(0);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragStart = (e: DragStartEvent) => {
    setActive((e.active.data.current as DragData) ?? null);
    dragKey.current = `drag:${Date.now()}`;
    startRevision.current = useBuilder.getState().revision;
  };

  // Moving a field into another section happens live so the target section makes room.
  const onDragOver = (e: DragOverEvent) => {
    const data = e.active.data.current as DragData | undefined;
    if (data?.kind !== 'field') return;
    const target = resolveFieldTarget(e);
    if (!target) return;
    const store = useBuilder.getState();
    const from = locateField(store.form!, data.fieldId);
    if (!from || from.section.id === target.sectionId) return;
    store.moveField(data.fieldId, target.sectionId, target.index, dragKey.current);
  };

  const onDragEnd = (e: DragEndEvent) => {
    setActive(null);
    const data = e.active.data.current as DragData | undefined;
    const store = useBuilder.getState();
    if (!data || !store.form) return;
    const over = e.over?.data.current as DragData | undefined;

    switch (data.kind) {
      case 'palette': {
        const target = resolveFieldTarget(e);
        if (target) store.addField(data.type, target);
        break;
      }
      case 'palette-section': {
        if (over?.kind === 'section') {
          const loc = locateSection(store.form, over.sectionId);
          if (loc) store.addSection(loc.page.id, loc.index);
        } else store.addSection();
        break;
      }
      case 'field': {
        if (over?.kind !== 'field' || over.fieldId === data.fieldId) break;
        const from = locateField(store.form, data.fieldId);
        const to = locateField(store.form, over.fieldId);
        if (from && to && from.section.id === to.section.id) store.moveField(data.fieldId, to.section.id, to.index, dragKey.current);
        break;
      }
      case 'section': {
        if (over?.kind !== 'section' || over.sectionId === data.sectionId) break;
        const to = locateSection(store.form, over.sectionId);
        if (to) store.moveSection(data.sectionId, to.index);
        break;
      }
    }
  };

  const onDragCancel = () => {
    setActive(null);
    // Roll back any live cross-section move.
    if (useBuilder.getState().revision !== startRevision.current) useBuilder.getState().undo();
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnd={onDragEnd}
      onDragCancel={onDragCancel}
      accessibility={{
        screenReaderInstructions: { draggable: 'Press space to pick up, use arrow keys to move, space to drop, escape to cancel.' },
      }}
    >
      {children}
      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }}>
        {active ? (
          <Box sx={{ pointerEvents: 'none' }}>
            <Overlay data={active} />
          </Box>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
