import CloudUpload from '@mui/icons-material/CloudUpload';
import InsertDriveFile from '@mui/icons-material/InsertDriveFile';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import {
  Box,
  Checkbox,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  FormGroup,
  FormHelperText,
  FormLabel,
  IconButton,
  InputAdornment,
  MenuItem,
  Radio,
  RadioGroup,
  Rating,
  Slider,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { memo, useId, useRef, useState, type ChangeEvent, type ReactNode, type Ref } from 'react';
import type { FileMeta, FormField, FormTheme } from '@formsmith/shared';

export interface FieldControlProps {
  field: FormField;
  value: unknown;
  onChange: (value: unknown) => void;
  onBlur?: () => void;
  error?: string;
  variant: FormTheme['inputVariant'];
  inputRef?: Ref<HTMLInputElement>;
  /** Builder canvas: render the real control but don't let it take focus. */
  readOnly?: boolean;
}

const TEXT_INPUT_TYPE: Partial<Record<FormField['type'], string>> = {
  text: 'text',
  email: 'email',
  phone: 'tel',
  url: 'url',
  number: 'number',
  date: 'date',
  time: 'time',
  datetime: 'datetime-local',
};

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function GroupWrapper({ field, error, children, id }: { field: FormField; error?: string; children: ReactNode; id: string }) {
  const required = !!field.validation.required;
  return (
    <FormControl component="fieldset" error={!!error} fullWidth sx={{ gap: 0.75 }}>
      <FormLabel component="legend" id={id} required={required} sx={{ fontWeight: 600, fontSize: 14, color: 'text.primary', mb: 0.5 }}>
        {field.label}
      </FormLabel>
      {children}
      {(error || field.helpText) && <FormHelperText sx={{ mx: 0 }}>{error || field.helpText}</FormHelperText>}
    </FormControl>
  );
}

function PasswordInput(props: FieldControlProps & { common: object }) {
  const [show, setShow] = useState(false);
  return (
    <TextField
      {...props.common}
      type={show ? 'text' : 'password'}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                size="small"
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow((s) => !s)}
                edge="end"
                tabIndex={props.readOnly ? -1 : 0}
              >
                {show ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
              </IconButton>
            </InputAdornment>
          ),
        },
        htmlInput: { tabIndex: props.readOnly ? -1 : undefined, autoComplete: 'new-password' },
      }}
    />
  );
}

function FileInput({ field, value, onChange, onBlur, error, readOnly }: FieldControlProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const files = (Array.isArray(value) ? value : []) as FileMeta[];
  const id = useId();

  const take = (list: FileList | null) => {
    if (!list) return;
    const picked = Array.from(list).map((f) => ({ name: f.name, size: f.size, type: f.type }));
    onChange(field.props.multipleFiles ? [...files, ...picked] : picked.slice(0, 1));
    onBlur?.();
  };

  return (
    <GroupWrapper field={field} error={error} id={id}>
      <Box
        role="button"
        tabIndex={readOnly ? -1 : 0}
        aria-labelledby={id}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          take(e.dataTransfer.files);
        }}
        sx={(t) => ({
          border: `1.5px dashed ${error ? t.palette.error.main : dragging ? t.palette.primary.main : alpha(t.palette.text.primary, 0.22)}`,
          borderRadius: `${t.shape.borderRadius}px`,
          bgcolor: dragging ? alpha(t.palette.primary.main, 0.08) : alpha(t.palette.text.primary, 0.02),
          p: 2.5,
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'all .15s ease',
          '&:hover, &:focus-visible': { borderColor: 'primary.main', bgcolor: alpha(t.palette.primary.main, 0.05), outline: 'none' },
        })}
      >
        <CloudUpload color="primary" sx={{ fontSize: 30, mb: 0.5 }} />
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          Drop {field.props.multipleFiles ? 'files' : 'a file'} here or{' '}
          <Box component="span" sx={{ color: 'primary.main' }}>
            browse
          </Box>
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {[field.props.accept, field.validation.maxFileSizeMb && `up to ${field.validation.maxFileSizeMb} MB`]
            .filter(Boolean)
            .join(' · ') || 'Any file type'}
        </Typography>
        <input
          ref={inputRef}
          type="file"
          hidden
          accept={field.props.accept}
          multiple={field.props.multipleFiles}
          onChange={(e) => {
            take(e.target.files);
            e.target.value = '';
          }}
        />
      </Box>
      {files.length > 0 && (
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1 }}>
          {files.map((f, i) => (
            <Chip
              key={`${f.name}-${i}`}
              icon={<InsertDriveFile />}
              label={`${f.name} · ${formatBytes(f.size)}`}
              onDelete={() => onChange(files.filter((_, j) => j !== i))}
              variant="outlined"
            />
          ))}
        </Stack>
      )}
    </GroupWrapper>
  );
}

function FieldControlImpl(props: FieldControlProps) {
  const { field, value, onChange, onBlur, error, variant, inputRef, readOnly } = props;
  const id = useId();
  const required = !!field.validation.required;
  const tabIndex = readOnly ? -1 : undefined;
  const options = field.options ?? [];

  switch (field.type) {
    case 'heading':
      return (
        <Typography variant={field.props.level ?? 'h5'} component="h3" sx={{ pt: 0.5 }}>
          {field.label}
        </Typography>
      );
    case 'paragraph':
      return (
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
          {field.props.content}
        </Typography>
      );
    case 'divider':
      return <Divider sx={{ my: 1 }} />;

    case 'checkbox':
    case 'switch': {
      const Control = field.type === 'checkbox' ? Checkbox : Switch;
      return (
        <FormControl error={!!error} fullWidth>
          <FormControlLabel
            control={
              <Control
                checked={value === true}
                onChange={(e) => onChange(e.target.checked)}
                onBlur={onBlur}
                slotProps={{ input: { tabIndex, ref: inputRef } }}
              />
            }
            label={
              <Typography variant="body2" sx={{ fontWeight: 500 }}>
                {field.label}
                {required && (
                  <Box component="span" sx={{ color: 'error.main', ml: 0.5 }}>
                    *
                  </Box>
                )}
              </Typography>
            }
          />
          {(error || field.helpText) && <FormHelperText sx={{ mx: 0 }}>{error || field.helpText}</FormHelperText>}
        </FormControl>
      );
    }

    case 'radio':
      return (
        <GroupWrapper field={field} error={error} id={id}>
          <RadioGroup
            aria-labelledby={id}
            row={field.props.direction === 'horizontal'}
            value={(value as string) ?? ''}
            onChange={(e) => onChange(e.target.value)}
            onBlur={onBlur}
          >
            {options.map((o, i) => (
              <FormControlLabel
                key={o.id}
                value={o.value}
                label={o.label}
                control={<Radio slotProps={{ input: { tabIndex, ref: i === 0 ? inputRef : undefined } }} />}
              />
            ))}
          </RadioGroup>
        </GroupWrapper>
      );

    case 'checkboxGroup': {
      const selected = new Set(Array.isArray(value) ? (value as string[]) : []);
      return (
        <GroupWrapper field={field} error={error} id={id}>
          <FormGroup row={field.props.direction === 'horizontal'} aria-labelledby={id} onBlur={onBlur}>
            {options.map((o, i) => (
              <FormControlLabel
                key={o.id}
                label={o.label}
                control={
                  <Checkbox
                    checked={selected.has(o.value)}
                    slotProps={{ input: { tabIndex, ref: i === 0 ? inputRef : undefined } }}
                    onChange={(e) => {
                      const next = new Set(selected);
                      if (e.target.checked) next.add(o.value);
                      else next.delete(o.value);
                      onChange(options.map((x) => x.value).filter((v) => next.has(v)));
                    }}
                  />
                }
              />
            ))}
          </FormGroup>
        </GroupWrapper>
      );
    }

    case 'slider': {
      const min = field.props.sliderMin ?? 0;
      const max = field.props.sliderMax ?? 100;
      const step = field.props.step ?? 1;
      const n = typeof value === 'number' ? value : Number(value ?? min);
      return (
        <GroupWrapper field={field} error={error} id={id}>
          <Box sx={{ px: 1.25, pt: 3 }}>
            <Slider
              aria-labelledby={id}
              value={Number.isFinite(n) ? n : min}
              min={min}
              max={max}
              step={step}
              marks={
                (max - min) / step <= 10
                  ? [
                      { value: min, label: String(min) },
                      { value: max, label: String(max) },
                    ]
                  : false
              }
              valueLabelDisplay="on"
              onChange={(_, v) => onChange(v as number)}
              onChangeCommitted={onBlur}
              slotProps={{ input: { tabIndex } }}
            />
          </Box>
        </GroupWrapper>
      );
    }

    case 'rating':
      return (
        <GroupWrapper field={field} error={error} id={id}>
          <Rating
            aria-labelledby={id}
            value={typeof value === 'number' ? value : value ? Number(value) : null}
            max={field.props.maxRating ?? 5}
            size="large"
            onChange={(_, v) => {
              onChange(v);
              onBlur?.();
            }}
            sx={{ '& .MuiRating-icon': { transition: 'transform .12s ease' }, '& .MuiRating-iconHover': { transform: 'scale(1.18)' } }}
          />
        </GroupWrapper>
      );

    case 'file':
      return <FileInput {...props} />;

    default:
      break;
  }

  // ── TextField-based controls ──────────────────────────────────────────────
  const helperText = error || field.helpText;
  const isDate = field.type === 'date' || field.type === 'time' || field.type === 'datetime';
  const adornments = {
    startAdornment: field.props.prefix ? <InputAdornment position="start">{field.props.prefix}</InputAdornment> : undefined,
    endAdornment: field.props.suffix ? <InputAdornment position="end">{field.props.suffix}</InputAdornment> : undefined,
  };
  const common = {
    id,
    fullWidth: true,
    variant,
    label: field.label,
    required,
    placeholder: field.placeholder,
    error: !!error,
    helperText,
    value: (value as string | number | undefined) ?? '',
    onChange: (e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value),
    onBlur,
    inputRef,
  };

  if (field.type === 'password') return <PasswordInput {...props} common={common} />;

  if (field.type === 'select' || field.type === 'multiselect') {
    const multiple = field.type === 'multiselect';
    const labelFor = (v: string) => options.find((o) => o.value === v)?.label ?? v;
    return (
      <TextField
        {...common}
        select
        value={multiple ? (Array.isArray(value) ? value : []) : ((value as string) ?? '')}
        onChange={(e) => onChange(e.target.value)}
        slotProps={{
          select: {
            multiple,
            displayEmpty: !!field.placeholder,
            renderValue: (selected: unknown) => {
              if (multiple) {
                const arr = selected as string[];
                if (!arr.length) return <Box sx={{ color: 'text.disabled' }}>{field.placeholder}</Box>;
                return (
                  <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                    {arr.map((v) => (
                      <Chip key={v} size="small" label={labelFor(v)} />
                    ))}
                  </Stack>
                );
              }
              const v = selected as string;
              return v ? labelFor(v) : <Box sx={{ color: 'text.disabled' }}>{field.placeholder}</Box>;
            },
            MenuProps: { slotProps: { paper: { sx: { maxHeight: 320 } } } },
          },
          inputLabel: field.placeholder ? { shrink: true } : undefined,
          htmlInput: { tabIndex },
        }}
      >
        {options.map((o) => (
          <MenuItem key={o.id} value={o.value}>
            {multiple && (
              <Checkbox size="small" checked={Array.isArray(value) && (value as string[]).includes(o.value)} sx={{ p: 0, mr: 1.25 }} />
            )}
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    );
  }

  return (
    <TextField
      {...common}
      type={TEXT_INPUT_TYPE[field.type] ?? 'text'}
      multiline={field.type === 'textarea'}
      minRows={field.type === 'textarea' ? (field.props.rows ?? 4) : undefined}
      slotProps={{
        input: adornments,
        inputLabel: isDate || field.placeholder ? { shrink: true } : undefined,
        htmlInput: {
          tabIndex,
          step: field.type === 'number' ? (field.props.step ?? 'any') : undefined,
          min: field.type === 'number' ? field.validation.min : isDate ? field.validation.minDate : undefined,
          max: field.type === 'number' ? field.validation.max : isDate ? field.validation.maxDate : undefined,
          maxLength: field.validation.maxLength,
        },
      }}
    />
  );
}

export const FieldControl = memo(FieldControlImpl);
