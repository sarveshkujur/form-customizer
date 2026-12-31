import Add from '@mui/icons-material/Add';
import Check from '@mui/icons-material/Check';
import ViewDay from '@mui/icons-material/ViewDay';
import ViewCarousel from '@mui/icons-material/ViewCarousel';
import { Box, Button, ButtonBase, Slider, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useMemo, type ReactNode } from 'react';
import {
  collectNames,
  slugify,
  uniqueName,
  type FormDefinition,
  type FormLayout,
  type FormPage,
  type FormSection,
} from '@formsmith/shared';
import { useBuilder } from '../store';
import { ConditionEditor } from './ConditionEditor';
import { FieldLabel, Group, NumberProp, Row, SwitchProp, TextProp, sanitizeKey } from './inputs';

// ── Section ─────────────────────────────────────────────────────────────────

export function SectionInspector({ section }: { section: FormSection }) {
  const update = useBuilder((s) => s.updateSection);
  const form = useBuilder((s) => s.form)!;
  const set = (recipe: (s: FormSection) => void, key?: string) => update(section.id, recipe, key && `section:${section.id}:${key}`);
  const repeat = section.repeat;
  const exclude = useMemo(() => section.fields.map((f) => f.id), [section.fields]);
  const keyTaken = repeat?.enabled && collectNames(form, section.id).has(section.name);

  return (
    <>
      <Group title="Section">
        <TextProp label="Title" value={section.title} onChange={(v) => set((s) => void (s.title = v), 'title')} />
        <TextProp
          label="Description"
          value={section.description}
          multiline
          minRows={2}
          onChange={(v) => set((s) => void (s.description = v), 'desc')}
        />
      </Group>
      <Group title="Repeatable">
        <SwitchProp
          label="Let respondents add multiple"
          checked={!!repeat?.enabled}
          hint="Great for guests, work history, line items…"
          onChange={(on) =>
            set((s) => {
              s.repeat = s.repeat
                ? { ...s.repeat, enabled: on }
                : { enabled: on, minItems: 1, maxItems: 5, addLabel: 'Add another', itemLabel: s.title.replace(/s$/i, '') || 'Item' };
              if (on && collectNames(form, s.id).has(s.name)) s.name = uniqueName(slugify(s.title || 'items'), collectNames(form, s.id));
            })
          }
        />
        {repeat?.enabled && (
          <>
            <Row>
              <NumberProp
                label="Minimum"
                min={0}
                max={repeat.maxItems}
                value={repeat.minItems}
                onChange={(v) => set((s) => void (s.repeat!.minItems = Math.max(0, v ?? 0)), 'min')}
              />
              <NumberProp
                label="Maximum"
                min={1}
                max={100}
                value={repeat.maxItems}
                onChange={(v) => set((s) => void (s.repeat!.maxItems = Math.max(1, v ?? 1)), 'max')}
              />
            </Row>
            <Row>
              <TextProp
                label="Item label"
                value={repeat.itemLabel}
                onChange={(v) => set((s) => void (s.repeat!.itemLabel = v), 'ilabel')}
              />
              <TextProp label="Add button" value={repeat.addLabel} onChange={(v) => set((s) => void (s.repeat!.addLabel = v), 'alabel')} />
            </Row>
            <TextProp
              label="Data key"
              value={section.name}
              error={!!keyTaken || !section.name}
              helperText={keyTaken ? 'This key is already used' : 'Answers are stored as a list under this key'}
              onChange={(v) => set((s) => void (s.name = sanitizeKey(v)), 'name')}
              onBlur={() => {
                if (keyTaken || !section.name)
                  set(
                    (s) => void (s.name = uniqueName(section.name || slugify(section.title || 'items'), collectNames(form, section.id))),
                    'name',
                  );
              }}
              slotProps={{ htmlInput: { style: { fontFamily: 'ui-monospace, monospace', fontSize: 13 } } }}
            />
          </>
        )}
      </Group>
      <Group title="Logic">
        <ConditionEditor
          subject="section"
          condition={section.condition}
          excludeIds={exclude}
          onChange={(c) =>
            set((s) => {
              if (c) s.condition = c;
              else delete s.condition;
            }, 'cond')
          }
        />
      </Group>
    </>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

export function PageInspector({ page }: { page: FormPage }) {
  const update = useBuilder((s) => s.updatePage);
  const index = useBuilder((s) => s.form!.pages.findIndex((p) => p.id === page.id));
  return (
    <Group title={`Step ${index + 1}`}>
      <TextProp
        label="Step title"
        value={page.title}
        onChange={(v) => update(page.id, (p) => void (p.title = v), `page:${page.id}:title`)}
      />
      <TextProp
        label="Description"
        multiline
        minRows={2}
        value={page.description}
        onChange={(v) => update(page.id, (p) => void (p.description = v), `page:${page.id}:desc`)}
      />
    </Group>
  );
}

// ── Form ────────────────────────────────────────────────────────────────────

const SWATCHES = [
  '#6750F8',
  '#2563EB',
  '#0EA5E9',
  '#14B8A6',
  '#16A34A',
  '#EAB308',
  '#EA580C',
  '#DC2626',
  '#DB2777',
  '#9333EA',
  '#475569',
  '#111827',
];

function LayoutCard({
  selected,
  onClick,
  icon,
  title,
  hint,
}: {
  selected: boolean;
  onClick: () => void;
  icon: ReactNode;
  title: string;
  hint: string;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      sx={(t) => ({
        flex: 1,
        flexDirection: 'column',
        alignItems: 'flex-start',
        textAlign: 'left',
        p: 1.5,
        borderRadius: '10px',
        border: `1.5px solid ${selected ? t.palette.primary.main : t.palette.divider}`,
        bgcolor: selected ? alpha(t.palette.primary.main, 0.08) : 'transparent',
        position: 'relative',
        transition: 'all .15s',
      })}
    >
      {selected && <Check sx={{ position: 'absolute', top: 8, right: 8, fontSize: 16, color: 'primary.main' }} />}
      <Box sx={{ color: selected ? 'primary.main' : 'text.secondary', mb: 0.75 }}>{icon}</Box>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>
        {title}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3 }}>
        {hint}
      </Typography>
    </ButtonBase>
  );
}

export function FormInspector({ form }: { form: FormDefinition }) {
  const update = useBuilder((s) => s.update);
  const addPage = useBuilder((s) => s.addPage);
  const s = form.settings;
  const set = (recipe: (f: FormDefinition) => void, key?: string) => update(recipe, key && `form:${key}`);
  const setLayout = (layout: FormLayout) => set((f) => void (f.settings.layout = layout));

  return (
    <>
      <Group title="Form">
        <TextProp label="Title" value={form.title} onChange={(v) => set((f) => void (f.title = v), 'title')} />
        <TextProp
          label="Description"
          multiline
          minRows={2}
          value={form.description}
          onChange={(v) => set((f) => void (f.description = v), 'desc')}
        />
      </Group>

      <Group title="Layout">
        <Stack direction="row" sx={{ gap: 1 }}>
          <LayoutCard
            selected={s.layout === 'single'}
            onClick={() => setLayout('single')}
            icon={<ViewDay />}
            title="Single page"
            hint="Everything on one page"
          />
          <LayoutCard
            selected={s.layout === 'multistep'}
            onClick={() => setLayout('multistep')}
            icon={<ViewCarousel />}
            title="Multistep"
            hint="One step at a time"
          />
        </Stack>
        {s.layout === 'multistep' && (
          <>
            {form.pages.length < 2 && (
              <Button size="small" variant="outlined" startIcon={<Add />} onClick={addPage}>
                Add a second step
              </Button>
            )}
            <SwitchProp label="Show progress" checked={s.showProgress} onChange={(v) => set((f) => void (f.settings.showProgress = v))} />
            {s.showProgress && (
              <ToggleButtonGroup
                exclusive
                size="small"
                fullWidth
                value={s.stepper}
                onChange={(_, v) => v && set((f) => void (f.settings.stepper = v))}
              >
                <ToggleButton value="steps">Step labels</ToggleButton>
                <ToggleButton value="progress">Progress bar</ToggleButton>
              </ToggleButtonGroup>
            )}
          </>
        )}
      </Group>

      <Group title="Appearance">
        <Box>
          <FieldLabel>Accent colour</FieldLabel>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1, mt: 1.25 }}>
            {SWATCHES.map((c) => (
              <ButtonBase
                key={c}
                aria-label={`Colour ${c}`}
                onClick={() => set((f) => void (f.settings.theme.primaryColor = c))}
                sx={{
                  aspectRatio: '1',
                  borderRadius: '50%',
                  bgcolor: c,
                  boxShadow: (t) =>
                    s.theme.primaryColor.toLowerCase() === c.toLowerCase()
                      ? `0 0 0 2px ${t.palette.background.paper}, 0 0 0 4px ${c}`
                      : `inset 0 0 0 1px ${alpha(t.palette.text.primary, 0.18)}`,
                  transition: 'transform .12s',
                  '&:hover': { transform: 'scale(1.1)' },
                }}
              />
            ))}
            <Box
              component="label"
              title="Custom colour"
              sx={{
                aspectRatio: '1',
                borderRadius: '50%',
                cursor: 'pointer',
                background: 'conic-gradient(red, yellow, lime, aqua, blue, magenta, red)',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <input
                type="color"
                value={s.theme.primaryColor}
                onChange={(e) => set((f) => void (f.settings.theme.primaryColor = e.target.value.toUpperCase()), 'color')}
                style={{ opacity: 0, position: 'absolute', inset: 0, cursor: 'pointer' }}
              />
            </Box>
          </Box>
        </Box>
        <Box>
          <FieldLabel>Corner radius · {s.theme.radius}px</FieldLabel>
          <Slider
            size="small"
            min={0}
            max={24}
            value={s.theme.radius}
            onChange={(_, v) => set((f) => void (f.settings.theme.radius = v as number), 'radius')}
          />
        </Box>
        <Box>
          <FieldLabel>Input style</FieldLabel>
          <ToggleButtonGroup
            exclusive
            size="small"
            fullWidth
            value={s.theme.inputVariant}
            onChange={(_, v) => v && set((f) => void (f.settings.theme.inputVariant = v))}
            sx={{ mt: 1.25 }}
          >
            <ToggleButton value="outlined">Outlined</ToggleButton>
            <ToggleButton value="filled">Filled</ToggleButton>
            <ToggleButton value="standard">Line</ToggleButton>
          </ToggleButtonGroup>
        </Box>
        <Box>
          <FieldLabel>Page background</FieldLabel>
          <ToggleButtonGroup
            exclusive
            size="small"
            fullWidth
            value={s.theme.background}
            onChange={(_, v) => v && set((f) => void (f.settings.theme.background = v))}
            sx={{ mt: 1.25 }}
          >
            <ToggleButton value="mesh">Mesh</ToggleButton>
            <ToggleButton value="gradient">Gradient</ToggleButton>
            <ToggleButton value="plain">Plain</ToggleButton>
          </ToggleButtonGroup>
        </Box>
      </Group>

      <Group title="After submit">
        <TextProp label="Submit button" value={s.submitLabel} onChange={(v) => set((f) => void (f.settings.submitLabel = v), 'submit')} />
        <TextProp label="Success title" value={s.successTitle} onChange={(v) => set((f) => void (f.settings.successTitle = v), 'stitle')} />
        <TextProp
          label="Success message"
          multiline
          minRows={2}
          value={s.successMessage}
          onChange={(v) => set((f) => void (f.settings.successMessage = v), 'smsg')}
        />
      </Group>
    </>
  );
}
