import Add from '@mui/icons-material/Add';
import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import Close from '@mui/icons-material/Close';
import { Box, Button, IconButton, InputBase, Stack, TextField, Tooltip } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useState } from 'react';
import { createId, type FieldOption } from '@formsmith/shared';

const toValue = (label: string) =>
  label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '') || 'option';

function uniqueValue(base: string, options: FieldOption[], exceptId?: string) {
  const taken = new Set(options.filter((o) => o.id !== exceptId).map((o) => o.value));
  if (!taken.has(base)) return base;
  let i = 2;
  while (taken.has(`${base}_${i}`)) i++;
  return `${base}_${i}`;
}

export function OptionsEditor({ options, onChange }: { options: FieldOption[]; onChange: (o: FieldOption[]) => void }) {
  const [bulk, setBulk] = useState<string | null>(null);

  const update = (id: string, patch: Partial<FieldOption>) =>
    onChange(
      options.map((o) => {
        if (o.id !== id) return o;
        const next = { ...o, ...patch };
        // Keep value in sync with the label until the author edits the value themselves.
        if (patch.label !== undefined && o.value === uniqueValue(toValue(o.label), options, o.id)) {
          next.value = uniqueValue(toValue(patch.label), options, o.id);
        }
        return next;
      }),
    );

  const move = (i: number, d: -1 | 1) => {
    const next = [...options];
    const [o] = next.splice(i, 1);
    next.splice(i + d, 0, o);
    onChange(next);
  };

  if (bulk !== null) {
    return (
      <Box>
        <TextField
          multiline
          minRows={5}
          fullWidth
          size="small"
          label="One option per line"
          value={bulk}
          onChange={(e) => setBulk(e.target.value)}
          autoFocus
        />
        <Stack direction="row" sx={{ gap: 1, mt: 1, justifyContent: 'flex-end' }}>
          <Button size="small" color="inherit" onClick={() => setBulk(null)}>
            Cancel
          </Button>
          <Button
            size="small"
            variant="contained"
            onClick={() => {
              const next: FieldOption[] = [];
              for (const label of bulk
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean)) {
                const existing = options.find((o) => o.label === label);
                next.push(existing ?? { id: createId(), label, value: uniqueValue(toValue(label), next) });
              }
              onChange(next);
              setBulk(null);
            }}
          >
            Apply
          </Button>
        </Stack>
      </Box>
    );
  }

  return (
    <Box>
      <Stack sx={{ gap: 0.75 }}>
        {options.map((o, i) => (
          <Stack
            key={o.id}
            direction="row"
            sx={(t) => ({
              alignItems: 'center',
              gap: 0.5,
              pl: 1.25,
              pr: 0.25,
              borderRadius: '8px',
              border: `1px solid ${t.palette.divider}`,
              bgcolor: alpha(t.palette.text.primary, 0.02),
              '&:focus-within': { borderColor: 'primary.main' },
              '&:hover .opt-move': { opacity: 1 },
            })}
          >
            <Box sx={{ flex: 1, minWidth: 0, py: 0.5 }}>
              <InputBase
                fullWidth
                value={o.label}
                onChange={(e) => update(o.id, { label: e.target.value })}
                sx={{ fontSize: 14, fontWeight: 500 }}
                slotProps={{ input: { 'aria-label': `Option ${i + 1} label` } }}
              />
              <InputBase
                fullWidth
                value={o.value}
                onChange={(e) => update(o.id, { value: e.target.value.replace(/\s+/g, '_') })}
                sx={{ fontSize: 11, fontFamily: 'ui-monospace, monospace', color: 'text.secondary', mt: -0.5 }}
                slotProps={{ input: { 'aria-label': `Option ${i + 1} value` } }}
              />
            </Box>
            <Stack direction="row" className="opt-move" sx={{ opacity: 0.35, transition: 'opacity .12s' }}>
              <IconButton size="small" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Move up">
                <ArrowUpward sx={{ fontSize: 15 }} />
              </IconButton>
              <IconButton size="small" disabled={i === options.length - 1} onClick={() => move(i, 1)} aria-label="Move down">
                <ArrowDownward sx={{ fontSize: 15 }} />
              </IconButton>
            </Stack>
            <Tooltip title="Remove">
              <IconButton size="small" onClick={() => onChange(options.filter((x) => x.id !== o.id))} aria-label="Remove option">
                <Close sx={{ fontSize: 16 }} />
              </IconButton>
            </Tooltip>
          </Stack>
        ))}
      </Stack>
      <Stack direction="row" sx={{ gap: 1, mt: 1 }}>
        <Button
          size="small"
          startIcon={<Add />}
          onClick={() => {
            const label = `Option ${options.length + 1}`;
            onChange([...options, { id: createId(), label, value: uniqueValue(toValue(label), options) }]);
          }}
        >
          Add option
        </Button>
        <Box sx={{ flex: 1 }} />
        <Button size="small" color="inherit" onClick={() => setBulk(options.map((o) => o.label).join('\n'))}>
          Bulk edit
        </Button>
      </Stack>
    </Box>
  );
}
