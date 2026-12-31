import { Box, ListItemIcon, MenuItem, Slider, Tab, Tabs, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import {
  FIELD_WIDTHS,
  INPUT_FIELD_TYPES,
  collectNames,
  isInputType,
  slugify,
  uniqueName,
  type FieldType,
  type FieldWidth,
  type FormField,
} from '@formsmith/shared';
import { FIELD_REGISTRY, hasOptions, isTextLike } from '../../../lib/fieldRegistry';
import { locateField, useBuilder } from '../store';
import { ConditionEditor } from './ConditionEditor';
import { FieldLabel, Group, NumberProp, Row, SwitchProp, TextProp, sanitizeKey } from './inputs';
import { OptionsEditor } from './OptionsEditor';

const WIDTH_LABEL: Record<FieldWidth, string> = { 3: '¼', 4: '⅓', 6: '½', 8: '⅔', 9: '¾', 12: 'Full' };

function GeneralTab({ field }: { field: FormField }) {
  const { updateField, setFieldLabel } = useBuilder.getState();
  const form = useBuilder((s) => s.form)!;
  const set = (recipe: (f: FormField) => void, key?: string) => updateField(field.id, recipe, key && `field:${field.id}:${key}`);
  const input = isInputType(field.type);
  const takenKeys = useMemo(() => collectNames(form, field.id), [form, field.id]);
  const keyTaken = takenKeys.has(field.name);

  return (
    <>
      <Group title="Content">
        {input && (
          <TextField
            select
            size="small"
            fullWidth
            label="Field type"
            value={field.type}
            onChange={(e) =>
              set((f) => {
                const t = e.target.value as FieldType;
                f.type = t;
                if (hasOptions(t) && !f.options?.length) f.options = FIELD_REGISTRY[t].defaults().options;
                if (!hasOptions(t)) delete f.options;
                delete f.defaultValue;
                f.props = { ...FIELD_REGISTRY[t].defaults().props, ...f.props };
              })
            }
          >
            {INPUT_FIELD_TYPES.map((t) => {
              const Icon = FIELD_REGISTRY[t].icon;
              return (
                <MenuItem key={t} value={t}>
                  <ListItemIcon sx={{ minWidth: 30 }}>
                    <Icon fontSize="small" sx={{ color: FIELD_REGISTRY[t].color }} />
                  </ListItemIcon>
                  {FIELD_REGISTRY[t].label}
                </MenuItem>
              );
            })}
          </TextField>
        )}

        {field.type !== 'divider' && field.type !== 'paragraph' && (
          <TextProp
            label={field.type === 'heading' ? 'Heading text' : 'Label'}
            value={field.label}
            onChange={(v) => setFieldLabel(field.id, v)}
            autoFocus={!field.label}
          />
        )}

        {field.type === 'paragraph' && (
          <TextProp
            label="Text"
            multiline
            minRows={4}
            value={field.props.content}
            onChange={(v) => set((f) => void (f.props.content = v), 'content')}
          />
        )}

        {field.type === 'heading' && (
          <Box>
            <FieldLabel>Size</FieldLabel>
            <ToggleButtonGroup
              exclusive
              size="small"
              fullWidth
              value={field.props.level ?? 'h5'}
              onChange={(_, v) => v && set((f) => void (f.props.level = v))}
              sx={{ mt: 1.25 }}
            >
              <ToggleButton value="h4">Large</ToggleButton>
              <ToggleButton value="h5">Medium</ToggleButton>
              <ToggleButton value="h6">Small</ToggleButton>
            </ToggleButtonGroup>
          </Box>
        )}

        {input && (
          <TextField
            size="small"
            fullWidth
            label="Field key"
            value={field.name}
            error={keyTaken || !field.name}
            helperText={keyTaken ? 'Another field already uses this key' : !field.name ? 'Required' : 'Used in submitted data and exports'}
            onChange={(e) => set((f) => void (f.name = sanitizeKey(e.target.value)), 'name')}
            onBlur={() => {
              if (keyTaken || !field.name) set((f) => void (f.name = uniqueName(field.name || slugify(field.label), takenKeys)), 'name');
            }}
            slotProps={{ htmlInput: { style: { fontFamily: 'ui-monospace, monospace', fontSize: 13 } } }}
          />
        )}

        {input && (isTextLike(field.type) || field.type === 'number' || field.type === 'select' || field.type === 'multiselect') && (
          <TextProp label="Placeholder" value={field.placeholder} onChange={(v) => set((f) => void (f.placeholder = v), 'placeholder')} />
        )}
        {input && (
          <TextProp
            label="Help text"
            value={field.helpText}
            onChange={(v) => set((f) => void (f.helpText = v), 'help')}
            multiline
            maxRows={4}
          />
        )}
      </Group>

      {hasOptions(field.type) && (
        <Group title="Options">
          <OptionsEditor options={field.options ?? []} onChange={(o) => set((f) => void (f.options = o), 'options')} />
          {(field.type === 'radio' || field.type === 'checkboxGroup') && (
            <ToggleButtonGroup
              exclusive
              size="small"
              fullWidth
              value={field.props.direction ?? 'vertical'}
              onChange={(_, v) => v && set((f) => void (f.props.direction = v))}
            >
              <ToggleButton value="vertical">Stacked</ToggleButton>
              <ToggleButton value="horizontal">Inline</ToggleButton>
            </ToggleButtonGroup>
          )}
        </Group>
      )}

      <Group title="Layout">
        <Box>
          <FieldLabel>Width</FieldLabel>
          <ToggleButtonGroup
            exclusive
            size="small"
            fullWidth
            value={field.width}
            onChange={(_, v) => v && set((f) => void (f.width = v))}
            sx={{ mt: 1.25 }}
          >
            {[...FIELD_WIDTHS].reverse().map((w) => (
              <ToggleButton key={w} value={w} sx={{ px: 0 }}>
                {WIDTH_LABEL[w]}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>
        {field.type === 'textarea' && (
          <Box>
            <FieldLabel>Rows: {field.props.rows ?? 4}</FieldLabel>
            <Slider
              size="small"
              min={2}
              max={12}
              value={field.props.rows ?? 4}
              onChange={(_, v) => set((f) => void (f.props.rows = v as number), 'rows')}
            />
          </Box>
        )}
        {(isTextLike(field.type) || field.type === 'number') && field.type !== 'textarea' && field.type !== 'password' && (
          <Row>
            <TextProp
              label="Prefix"
              value={field.props.prefix}
              onChange={(v) => set((f) => void (f.props.prefix = v), 'prefix')}
              placeholder="₹"
            />
            <TextProp
              label="Suffix"
              value={field.props.suffix}
              onChange={(v) => set((f) => void (f.props.suffix = v), 'suffix')}
              placeholder="kg"
            />
          </Row>
        )}
      </Group>

      {(field.type === 'slider' || field.type === 'rating' || field.type === 'file' || field.type === 'number') && (
        <Group title="Settings">
          {field.type === 'slider' && (
            <Row>
              <NumberProp label="Min" value={field.props.sliderMin} onChange={(v) => set((f) => void (f.props.sliderMin = v), 'smin')} />
              <NumberProp label="Max" value={field.props.sliderMax} onChange={(v) => set((f) => void (f.props.sliderMax = v), 'smax')} />
              <NumberProp
                label="Step"
                value={field.props.step}
                min={0}
                onChange={(v) => set((f) => void (f.props.step = v || undefined), 'step')}
              />
            </Row>
          )}
          {field.type === 'number' && (
            <NumberProp
              label="Step"
              value={field.props.step}
              min={0}
              onChange={(v) => set((f) => void (f.props.step = v || undefined), 'step')}
            />
          )}
          {field.type === 'rating' && (
            <Box>
              <FieldLabel>Stars: {field.props.maxRating ?? 5}</FieldLabel>
              <Slider
                size="small"
                min={3}
                max={10}
                marks
                value={field.props.maxRating ?? 5}
                onChange={(_, v) => set((f) => void (f.props.maxRating = v as number), 'stars')}
              />
            </Box>
          )}
          {field.type === 'file' && (
            <>
              <TextProp
                label="Accepted types"
                placeholder=".pdf,image/*"
                value={field.props.accept}
                onChange={(v) => set((f) => void (f.props.accept = v || undefined), 'accept')}
              />
              <SwitchProp
                label="Allow multiple files"
                checked={!!field.props.multipleFiles}
                onChange={(v) => set((f) => void (f.props.multipleFiles = v))}
              />
            </>
          )}
        </Group>
      )}

      {input && field.type !== 'file' && field.type !== 'rating' && field.type !== 'slider' && field.type !== 'password' && (
        <Group title="Default value" defaultOpen={false}>
          <DefaultValueInput field={field} onChange={(v) => set((f) => void (f.defaultValue = v), 'default')} />
        </Group>
      )}
    </>
  );
}

function DefaultValueInput({ field, onChange }: { field: FormField; onChange: (v: FormField['defaultValue']) => void }) {
  if (field.type === 'checkbox' || field.type === 'switch')
    return <SwitchProp label="Checked by default" checked={field.defaultValue === true} onChange={onChange} />;
  if (field.type === 'select' || field.type === 'radio')
    return (
      <TextField
        select
        size="small"
        fullWidth
        label="Default"
        value={(field.defaultValue as string) ?? ''}
        onChange={(e) => onChange(e.target.value || undefined)}
      >
        <MenuItem value="">
          <em>None</em>
        </MenuItem>
        {(field.options ?? []).map((o) => (
          <MenuItem key={o.id} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    );
  if (field.type === 'multiselect' || field.type === 'checkboxGroup')
    return (
      <TextField
        select
        size="small"
        fullWidth
        label="Default"
        value={Array.isArray(field.defaultValue) ? field.defaultValue : []}
        onChange={(e) => onChange(e.target.value as unknown as string[])}
        slotProps={{ select: { multiple: true } }}
      >
        {(field.options ?? []).map((o) => (
          <MenuItem key={o.id} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    );
  const type =
    field.type === 'date'
      ? 'date'
      : field.type === 'time'
        ? 'time'
        : field.type === 'datetime'
          ? 'datetime-local'
          : field.type === 'number'
            ? 'number'
            : 'text';
  return (
    <TextField
      size="small"
      fullWidth
      type={type}
      label="Default"
      value={(field.defaultValue as string) ?? ''}
      onChange={(e) => onChange(e.target.value || undefined)}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  );
}

function ValidationTab({ field }: { field: FormField }) {
  const updateField = useBuilder((s) => s.updateField);
  const v = field.validation;
  const set = (recipe: (f: FormField) => void, key: string) => updateField(field.id, recipe, `field:${field.id}:v:${key}`);
  const num = (k: keyof FormField['validation']) => (value: number | undefined) =>
    set((f) => {
      if (value === undefined) delete f.validation[k];
      else (f.validation as Record<string, unknown>)[k] = value;
    }, k);

  if (!isInputType(field.type))
    return (
      <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>
        Layout elements don’t collect answers, so there’s nothing to validate.
      </Typography>
    );

  return (
    <Group title="Rules">
      <SwitchProp
        label="Required"
        checked={!!v.required}
        onChange={(on) => set((f) => void (f.validation.required = on || undefined), 'required')}
        hint={field.type === 'checkbox' || field.type === 'switch' ? 'Respondents must check this to continue.' : undefined}
      />
      {isTextLike(field.type) && (
        <>
          <Row>
            <NumberProp label="Min length" value={v.minLength} min={0} onChange={num('minLength')} />
            <NumberProp label="Max length" value={v.maxLength} min={1} onChange={num('maxLength')} />
          </Row>
          {field.type !== 'email' && field.type !== 'url' && (
            <>
              <TextProp
                label="Pattern (regex)"
                placeholder="^[A-Z]{5}[0-9]{4}[A-Z]$"
                value={v.pattern}
                onChange={(val) => set((f) => void (f.validation.pattern = val || undefined), 'pattern')}
                slotProps={{ htmlInput: { style: { fontFamily: 'ui-monospace, monospace', fontSize: 13 } } }}
                error={(() => {
                  try {
                    if (v.pattern) new RegExp(v.pattern);
                    return false;
                  } catch {
                    return true;
                  }
                })()}
              />
              {v.pattern && (
                <TextProp
                  label="Pattern error message"
                  value={v.patternMessage}
                  onChange={(val) => set((f) => void (f.validation.patternMessage = val || undefined), 'pmsg')}
                />
              )}
            </>
          )}
        </>
      )}
      {field.type === 'number' && (
        <Row>
          <NumberProp label="Minimum" value={v.min} onChange={num('min')} />
          <NumberProp label="Maximum" value={v.max} onChange={num('max')} />
        </Row>
      )}
      {(field.type === 'multiselect' || field.type === 'checkboxGroup') && (
        <Row>
          <NumberProp label="Min selected" value={v.minSelected} min={0} onChange={num('minSelected')} />
          <NumberProp label="Max selected" value={v.maxSelected} min={1} onChange={num('maxSelected')} />
        </Row>
      )}
      {(field.type === 'date' || field.type === 'datetime' || field.type === 'time') && (
        <Row>
          {(['minDate', 'maxDate'] as const).map((k) => (
            <TextField
              key={k}
              size="small"
              type={field.type === 'date' ? 'date' : field.type === 'time' ? 'time' : 'datetime-local'}
              label={k === 'minDate' ? 'Earliest' : 'Latest'}
              value={v[k] ?? ''}
              onChange={(e) => set((f) => void (f.validation[k] = e.target.value || undefined), k)}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          ))}
        </Row>
      )}
      {field.type === 'file' && (
        <Row>
          <NumberProp label="Max size (MB)" value={v.maxFileSizeMb} min={1} onChange={num('maxFileSizeMb')} />
          {field.props.multipleFiles && <NumberProp label="Max files" value={v.maxFiles} min={1} onChange={num('maxFiles')} />}
        </Row>
      )}
    </Group>
  );
}

export function FieldInspector({ field }: { field: FormField }) {
  const [tab, setTab] = useState(0);
  const form = useBuilder((s) => s.form)!;
  const updateField = useBuilder((s) => s.updateField);
  const loc = locateField(form, field.id);
  const repeatKey = loc?.section.repeat?.enabled ? loc.section.name : undefined;
  const exclude = useMemo(() => [field.id], [field.id]);

  return (
    <>
      <Tabs
        value={tab}
        onChange={(_, v) => setTab(v)}
        variant="fullWidth"
        sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 40, '& .MuiTab-root': { minHeight: 40, fontSize: 13 } }}
      >
        <Tab label="General" />
        <Tab label="Validation" />
        <Tab label={field.condition ? 'Logic •' : 'Logic'} />
      </Tabs>
      {tab === 0 && <GeneralTab field={field} />}
      {tab === 1 && <ValidationTab field={field} />}
      {tab === 2 && (
        <Box sx={{ p: 2 }}>
          <ConditionEditor
            subject="field"
            condition={field.condition}
            excludeIds={exclude}
            repeatKey={repeatKey}
            onChange={(c) =>
              updateField(
                field.id,
                (f) => {
                  if (c) f.condition = c;
                  else delete f.condition;
                },
                `field:${field.id}:cond`,
              )
            }
          />
        </Box>
      )}
    </>
  );
}
