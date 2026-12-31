import { useDndContext } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import CallSplit from '@mui/icons-material/CallSplit';
import ContentCopy from '@mui/icons-material/ContentCopy';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import DragIndicator from '@mui/icons-material/DragIndicator';
import { Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { memo } from 'react';
import { defaultValueFor, type FormField, type FormTheme } from '@formsmith/shared';
import { FIELD_REGISTRY } from '../../../lib/fieldRegistry';
import { FieldControl } from '../../renderer/FieldControl';
import { selectIsSelected, useBuilder } from '../store';
import type { DragData } from './dnd';

const noop = () => {};

export const FieldCard = memo(function FieldCard({ field, variant }: { field: FormField; variant: FormTheme['inputVariant'] }) {
  const selected = useBuilder(selectIsSelected(field.id));
  const select = useBuilder((s) => s.select);
  const duplicate = useBuilder((s) => s.duplicateField);
  const remove = useBuilder((s) => s.removeField);
  const { active } = useDndContext();
  const data: DragData = { kind: 'field', fieldId: field.id };
  const { setNodeRef, attributes, listeners, transform, transition, isDragging, isOver } = useSortable({ id: field.id, data });
  const meta = FIELD_REGISTRY[field.type];
  const paletteOver = isOver && (active?.data.current as DragData | undefined)?.kind === 'palette';
  const conditional = !!field.condition?.rules.length;

  return (
    <Box
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={(e) => {
        e.stopPropagation();
        select({ kind: 'field', id: field.id });
      }}
      aria-label={`${meta.label}: ${field.label}`}
      sx={(t) => ({
        gridColumn: `span ${field.width}`,
        '@container (max-width: 560px)': { gridColumn: 'span 12' },
        position: 'relative',
        minWidth: 0,
        p: 1.5,
        pt: 4.25,
        borderRadius: `${t.shape.borderRadius}px`,
        cursor: isDragging ? 'grabbing' : 'grab',
        outline: 'none',
        transform: CSS.Translate.toString(transform),
        transition: transition ?? 'box-shadow .15s ease, background-color .15s ease',
        opacity: isDragging ? 0.35 : 1,
        zIndex: isDragging ? 2 : 'auto',
        bgcolor: selected ? alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.1 : 0.05) : 'transparent',
        boxShadow: selected
          ? `0 0 0 2px ${t.palette.primary.main}, 0 10px 30px -14px ${alpha(t.palette.primary.main, 0.6)}`
          : `0 0 0 1px transparent`,
        '&:hover': {
          bgcolor: selected ? undefined : alpha(t.palette.text.primary, 0.03),
          boxShadow: selected ? undefined : `0 0 0 1px ${alpha(t.palette.primary.main, 0.45)}`,
        },
        '&:hover .fs-field-tools, &:focus-visible .fs-field-tools': { opacity: 1 },
        '&:focus-visible': { boxShadow: `0 0 0 2px ${t.palette.primary.main}` },
        '&::before': paletteOver
          ? {
              content: '""',
              position: 'absolute',
              left: 8,
              right: 8,
              top: -6,
              height: 4,
              borderRadius: '4px',
              bgcolor: 'primary.main',
              boxShadow: `0 0 12px ${t.palette.primary.main}`,
            }
          : undefined,
      })}
    >
      {/* header strip */}
      <Stack
        direction="row"
        sx={{ position: 'absolute', top: 6, left: 10, right: 6, alignItems: 'center', gap: 0.75, pointerEvents: 'none' }}
      >
        <DragIndicator sx={{ fontSize: 15, color: 'text.disabled' }} />
        <meta.icon sx={{ fontSize: 14, color: meta.color }} />
        <Typography variant="caption" noWrap sx={{ fontWeight: 600, color: 'text.secondary', fontSize: 11 }}>
          {meta.label}
          {field.name && meta.category !== 'Layout' && (
            <Box component="span" sx={{ opacity: 0.6, fontFamily: 'ui-monospace, monospace', ml: 0.75 }}>
              {field.name}
            </Box>
          )}
        </Typography>
        {conditional && (
          <Tooltip title="Has conditional logic">
            <CallSplit sx={{ fontSize: 14, color: 'warning.main', pointerEvents: 'auto' }} />
          </Tooltip>
        )}
        <Box sx={{ flex: 1 }} />
        <Stack
          direction="row"
          className="fs-field-tools"
          sx={{ opacity: selected ? 1 : 0, transition: 'opacity .12s', pointerEvents: 'auto', gap: 0.25, mt: -0.5 }}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <Tooltip title="Duplicate (Ctrl+D)">
            <IconButton size="small" onClick={(e) => (e.stopPropagation(), duplicate(field.id))} sx={{ p: 0.4 }}>
              <ContentCopy sx={{ fontSize: 15 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete (Del)">
            <IconButton
              size="small"
              onClick={(e) => (e.stopPropagation(), remove(field.id))}
              sx={{ p: 0.4, '&:hover': { color: 'error.main' } }}
            >
              <DeleteOutline sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>

      {/* live, non-interactive preview of the real control */}
      <Box sx={{ pointerEvents: 'none', userSelect: 'none' }} aria-hidden>
        <FieldControl field={field} value={defaultValueFor(field)} onChange={noop} variant={variant} readOnly />
      </Box>
    </Box>
  );
});
