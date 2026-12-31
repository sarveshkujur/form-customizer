import ExpandMore from '@mui/icons-material/ExpandMore';
import { Box, Collapse, FormControlLabel, IconButton, Stack, Switch, TextField, Typography, type TextFieldProps } from '@mui/material';
import { useState, type ReactNode } from 'react';

export function Group({
  title,
  children,
  defaultOpen = true,
  action,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
  action?: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Box sx={{ borderBottom: 1, borderColor: 'divider', '&:last-of-type': { borderBottom: 0 } }}>
      <Stack
        direction="row"
        sx={{ alignItems: 'center', px: 2, py: 1, cursor: 'pointer', userSelect: 'none' }}
        onClick={() => setOpen((o) => !o)}
      >
        <Typography
          variant="caption"
          sx={{ flex: 1, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: 'text.secondary', fontSize: 11 }}
        >
          {title}
        </Typography>
        {action && <Box onClick={(e) => e.stopPropagation()}>{action}</Box>}
        <IconButton
          size="small"
          sx={{ transform: open ? 'none' : 'rotate(-90deg)', transition: 'transform .15s' }}
          aria-label={open ? 'Collapse' : 'Expand'}
        >
          <ExpandMore fontSize="small" />
        </IconButton>
      </Stack>
      <Collapse in={open}>
        <Stack sx={{ gap: 2, px: 2, pb: 2.25 }}>{children}</Stack>
      </Collapse>
    </Box>
  );
}

export function TextProp({
  label,
  value,
  onChange,
  ...rest
}: { label: string; value: string | undefined; onChange: (v: string) => void } & Omit<TextFieldProps, 'value' | 'onChange' | 'label'>) {
  return <TextField size="small" fullWidth label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} />;
}

export function NumberProp({
  label,
  value,
  onChange,
  min,
  max,
  step,
  placeholder,
  helperText,
}: {
  label: string;
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  helperText?: string;
}) {
  return (
    <TextField
      size="small"
      fullWidth
      type="number"
      label={label}
      value={value ?? ''}
      placeholder={placeholder}
      helperText={helperText}
      onChange={(e) => {
        const v = e.target.value;
        onChange(v === '' ? undefined : Number(v));
      }}
      slotProps={{ htmlInput: { min, max, step } }}
    />
  );
}

export function SwitchProp({
  label,
  checked,
  onChange,
  hint,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}) {
  return (
    <Box>
      <FormControlLabel
        sx={{ mx: 0, width: '100%', justifyContent: 'space-between' }}
        labelPlacement="start"
        control={<Switch size="small" checked={checked} onChange={(e) => onChange(e.target.checked)} />}
        label={
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {label}
          </Typography>
        }
      />
      {hint && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: -0.25 }}>
          {hint}
        </Typography>
      )}
    </Box>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>{children}</Box>;
}

export function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <Typography variant="caption" sx={{ fontWeight: 600, color: 'text.secondary', mb: -1 }}>
      {children}
    </Typography>
  );
}

/** Keys must be valid identifiers: letters, digits, underscores, not starting with a digit. */
export function sanitizeKey(raw: string): string {
  const s = raw
    .replace(/\s+/g, '_')
    .replace(/[^A-Za-z0-9_]/g, '')
    .slice(0, 64);
  return /^[0-9]/.test(s) ? `_${s}` : s;
}
