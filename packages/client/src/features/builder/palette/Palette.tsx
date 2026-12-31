import { useDraggable } from '@dnd-kit/core';
import Search from '@mui/icons-material/Search';
import ViewAgenda from '@mui/icons-material/ViewAgenda';
import { Box, ButtonBase, InputAdornment, TextField, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { memo, useDeferredValue, useMemo, useState, type ReactNode } from 'react';
import type { FieldType } from '@formsmith/shared';
import { FIELD_CATEGORIES, FIELD_REGISTRY, type FieldMeta } from '../../../lib/fieldRegistry';
import { dndId, type DragData } from '../canvas/dnd';
import { useBuilder } from '../store';

function Tile({
  id,
  data,
  color,
  icon,
  label,
  hint,
  onClick,
}: {
  id: string;
  data: DragData;
  color: string;
  icon: ReactNode;
  label: string;
  hint: string;
  onClick: () => void;
}) {
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({ id, data });
  return (
    <Tooltip title={hint} placement="right" enterDelay={700}>
      <ButtonBase
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        onClick={onClick}
        sx={(t) => ({
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 1,
          p: 1.25,
          borderRadius: '10px',
          border: `1px solid ${t.palette.divider}`,
          bgcolor: alpha(t.palette.background.paper, 0.6),
          textAlign: 'left',
          cursor: 'grab',
          opacity: isDragging ? 0.4 : 1,
          transition: 'transform .12s ease, border-color .12s, box-shadow .12s, background-color .12s',
          '&:hover': {
            borderColor: alpha(color, 0.6),
            bgcolor: alpha(color, 0.07),
            transform: 'translateY(-1px)',
            boxShadow: `0 8px 20px -12px ${alpha(color, 0.8)}`,
          },
          '&:focus-visible': { outline: `2px solid ${color}`, outlineOffset: 1 },
        })}
      >
        <Box sx={{ width: 28, height: 28, borderRadius: '7px', display: 'grid', placeItems: 'center', bgcolor: alpha(color, 0.14), color }}>
          {icon}
        </Box>
        <Typography variant="caption" sx={{ fontWeight: 650, lineHeight: 1.2, fontSize: 12 }}>
          {label}
        </Typography>
      </ButtonBase>
    </Tooltip>
  );
}

const FieldTile = memo(function FieldTile({ meta }: { meta: FieldMeta }) {
  const addField = useBuilder((s) => s.addField);
  const Icon = meta.icon;
  return (
    <Tile
      id={dndId.palette(meta.type)}
      data={{ kind: 'palette', type: meta.type as FieldType }}
      color={meta.color}
      icon={<Icon sx={{ fontSize: 17 }} />}
      label={meta.label}
      hint={`${meta.description} — click to add, or drag onto the canvas`}
      onClick={() => addField(meta.type)}
    />
  );
});

export function Palette() {
  const [query, setQuery] = useState('');
  const q = useDeferredValue(query.trim().toLowerCase());
  const addSection = useBuilder((s) => s.addSection);
  const groups = useMemo(
    () =>
      FIELD_CATEGORIES.map((category) => ({
        category,
        items: Object.values(FIELD_REGISTRY).filter(
          (m) =>
            m.category === category &&
            (!q || m.label.toLowerCase().includes(q) || m.description.toLowerCase().includes(q) || m.type.includes(q)),
        ),
      })).filter((g) => g.items.length),
    [q],
  );

  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ p: 2, pb: 1.5 }}>
        <Typography variant="overline" color="text.secondary">
          Elements
        </Typography>
        <TextField
          size="small"
          fullWidth
          placeholder="Search fields…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          sx={{ mt: 0.5 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <Search fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>
      <Box sx={{ flex: 1, overflow: 'auto', px: 2, pb: 3 }}>
        {!q && (
          <Box sx={{ mb: 2.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1 }}>
              Structure
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: 1 }}>
              <Tile
                id={dndId.paletteSection}
                data={{ kind: 'palette-section' }}
                color="#38BDF8"
                icon={<ViewAgenda sx={{ fontSize: 17 }} />}
                label="Section"
                hint="Group fields into a card — click to add, or drag between sections"
                onClick={() => addSection()}
              />
            </Box>
          </Box>
        )}
        {groups.map(({ category, items }) => (
          <Box key={category} sx={{ mb: 2.5 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: 'text.secondary', display: 'block', mb: 1 }}>
              {category}
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
              {items.map((m) => (
                <FieldTile key={m.type} meta={m} />
              ))}
            </Box>
          </Box>
        ))}
        {!groups.length && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', mt: 4 }}>
            No fields match “{query}”.
          </Typography>
        )}
      </Box>
    </Box>
  );
}
