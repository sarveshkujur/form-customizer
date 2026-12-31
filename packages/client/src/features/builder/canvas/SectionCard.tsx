import { useDndContext, useDroppable } from '@dnd-kit/core';
import { SortableContext, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Add from '@mui/icons-material/Add';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import CallSplit from '@mui/icons-material/CallSplit';
import ContentCopy from '@mui/icons-material/ContentCopy';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import DragHandle from '@mui/icons-material/DragHandle';
import MoreHoriz from '@mui/icons-material/MoreHoriz';
import Repeat from '@mui/icons-material/Repeat';
import {
  Box,
  Button,
  Chip,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { memo, useMemo, useState } from 'react';
import type { FormSection, FormTheme } from '@formsmith/shared';
import { selectIsSelected, useBuilder } from '../store';
import { dndId, type DragData } from './dnd';
import { FieldCard } from './FieldCard';
import { QuickAddMenu } from './QuickAddMenu';

interface Props {
  section: FormSection;
  pageId: string;
  index: number;
  count: number;
  variant: FormTheme['inputVariant'];
}

export const SectionCard = memo(function SectionCard({ section, pageId, index, count, variant }: Props) {
  const selected = useBuilder(selectIsSelected(section.id));
  const { select, addField, duplicateSection, removeSection, moveSection } = useBuilder.getState();
  const [menuEl, setMenuEl] = useState<HTMLElement | null>(null);
  const [addEl, setAddEl] = useState<HTMLElement | null>(null);

  const sortData: DragData = { kind: 'section', sectionId: section.id, pageId };
  const {
    setNodeRef,
    setActivatorNodeRef,
    attributes,
    listeners,
    transform,
    transition,
    isDragging,
    isOver: sectionOver,
  } = useSortable({
    id: dndId.section(section.id),
    data: sortData,
  });
  const bodyData: DragData = { kind: 'body', sectionId: section.id };
  const { setNodeRef: setBodyRef, isOver: bodyOver } = useDroppable({ id: dndId.body(section.id), data: bodyData });
  const { active } = useDndContext();
  const activeKind = (active?.data.current as DragData | undefined)?.kind;
  const fieldDragging = activeKind === 'field' || activeKind === 'palette';
  const highlight = fieldDragging && bodyOver;
  const fieldIds = useMemo(() => section.fields.map((f) => f.id), [section.fields]);
  const repeat = section.repeat?.enabled ? section.repeat : undefined;

  return (
    <Paper
      ref={setNodeRef}
      onClick={(e) => {
        e.stopPropagation();
        select({ kind: 'section', id: section.id });
      }}
      sx={(t) => ({
        position: 'relative',
        borderRadius: `${Number(t.shape.borderRadius) + 6}px`,
        border: `1px solid ${selected ? t.palette.primary.main : t.palette.divider}`,
        bgcolor: alpha(t.palette.background.paper, t.palette.mode === 'dark' ? 0.72 : 0.92),
        backdropFilter: 'blur(10px)',
        boxShadow: selected
          ? `0 0 0 3px ${alpha(t.palette.primary.main, 0.18)}, 0 20px 50px -24px ${alpha(t.palette.primary.main, 0.5)}`
          : t.palette.mode === 'dark'
            ? '0 16px 40px -28px rgba(0,0,0,.8)'
            : '0 16px 40px -28px rgba(40,30,120,.25)',
        transform: CSS.Translate.toString(transform),
        transition: transition ?? 'border-color .15s, box-shadow .15s',
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 3 : 'auto',
        outline: activeKind === 'palette-section' && sectionOver ? `2px dashed ${t.palette.primary.main}` : 'none',
        outlineOffset: 4,
      })}
    >
      {/* header */}
      <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1, px: 2, pt: 1.75, pb: 1 }}>
        <Tooltip title="Drag to reorder section">
          <IconButton
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            size="small"
            sx={{ cursor: 'grab', mt: 0.1, color: 'text.disabled', '&:active': { cursor: 'grabbing' } }}
            aria-label="Reorder section"
          >
            <DragHandle fontSize="small" />
          </IconButton>
        </Tooltip>
        <Box sx={{ flex: 1, minWidth: 0, pt: 0.4 }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3 }} noWrap>
              {section.title || (
                <Box component="span" sx={{ color: 'text.disabled' }}>
                  Untitled section
                </Box>
              )}
            </Typography>
            {repeat && (
              <Chip
                size="small"
                icon={<Repeat sx={{ fontSize: '14px !important' }} />}
                label={`Repeatable · ${repeat.minItems}–${repeat.maxItems}`}
                color="info"
                variant="outlined"
                sx={{ height: 22, fontSize: 11 }}
              />
            )}
            {!!section.condition?.rules.length && (
              <Chip
                size="small"
                icon={<CallSplit sx={{ fontSize: '14px !important' }} />}
                label="Conditional"
                color="warning"
                variant="outlined"
                sx={{ height: 22, fontSize: 11 }}
              />
            )}
          </Stack>
          {section.description && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }} noWrap>
              {section.description}
            </Typography>
          )}
        </Box>
        <IconButton size="small" onClick={(e) => (e.stopPropagation(), setMenuEl(e.currentTarget))} aria-label="Section actions">
          <MoreHoriz fontSize="small" />
        </IconButton>
        <Menu anchorEl={menuEl} open={!!menuEl} onClose={() => setMenuEl(null)} onClick={(e) => e.stopPropagation()}>
          <MenuItem disabled={index === 0} onClick={() => (moveSection(section.id, index - 1), setMenuEl(null))}>
            <ListItemIcon>
              <ArrowUpward fontSize="small" />
            </ListItemIcon>
            <ListItemText>Move up</ListItemText>
          </MenuItem>
          <MenuItem disabled={index === count - 1} onClick={() => (moveSection(section.id, index + 1), setMenuEl(null))}>
            <ListItemIcon>
              <ArrowDownward fontSize="small" />
            </ListItemIcon>
            <ListItemText>Move down</ListItemText>
          </MenuItem>
          <MenuItem onClick={() => (duplicateSection(section.id), setMenuEl(null))}>
            <ListItemIcon>
              <ContentCopy fontSize="small" />
            </ListItemIcon>
            <ListItemText>Duplicate</ListItemText>
          </MenuItem>
          <MenuItem onClick={() => (removeSection(section.id), setMenuEl(null))} sx={{ color: 'error.main' }}>
            <ListItemIcon>
              <DeleteOutline fontSize="small" color="error" />
            </ListItemIcon>
            <ListItemText>Delete section</ListItemText>
          </MenuItem>
        </Menu>
      </Stack>

      {/* body (drop zone) */}
      <Box
        ref={setBodyRef}
        sx={(t) => ({
          mx: 1.25,
          mb: 1.25,
          p: 1,
          minHeight: 96,
          borderRadius: `${t.shape.borderRadius}px`,
          transition: 'background-color .15s, box-shadow .15s',
          bgcolor: highlight ? alpha(t.palette.primary.main, 0.06) : 'transparent',
          boxShadow: highlight ? `inset 0 0 0 1.5px ${alpha(t.palette.primary.main, 0.5)}` : 'none',
          containerType: 'inline-size',
        })}
      >
        <SortableContext items={fieldIds} strategy={rectSortingStrategy}>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 1 }}>
            {section.fields.map((f) => (
              <FieldCard key={f.id} field={f} variant={variant} />
            ))}
          </Box>
        </SortableContext>

        {section.fields.length === 0 ? (
          <Box
            sx={(t) => ({
              display: 'grid',
              placeItems: 'center',
              minHeight: 110,
              borderRadius: `${t.shape.borderRadius}px`,
              border: `1.5px dashed ${alpha(t.palette.text.primary, highlight ? 0 : 0.16)}`,
              color: 'text.secondary',
              textAlign: 'center',
              p: 2,
            })}
          >
            <Box>
              <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
                Drag fields here
              </Typography>
              <Button size="small" startIcon={<Add />} onClick={(e) => (e.stopPropagation(), setAddEl(e.currentTarget))}>
                Add a field
              </Button>
            </Box>
          </Box>
        ) : (
          <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1 }}>
            <Button
              size="small"
              startIcon={<Add />}
              color="inherit"
              onClick={(e) => (e.stopPropagation(), setAddEl(e.currentTarget))}
              sx={{ color: 'text.secondary', opacity: 0.7, '&:hover': { opacity: 1 } }}
            >
              Add field
            </Button>
          </Box>
        )}
        <QuickAddMenu anchorEl={addEl} onClose={() => setAddEl(null)} onPick={(type) => addField(type, { sectionId: section.id })} />
      </Box>
    </Paper>
  );
});
