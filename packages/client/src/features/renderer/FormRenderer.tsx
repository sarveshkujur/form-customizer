import Add from '@mui/icons-material/Add';
import ArrowBack from '@mui/icons-material/ArrowBack';
import ArrowForward from '@mui/icons-material/ArrowForward';
import Check from '@mui/icons-material/Check';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Collapse,
  IconButton,
  LinearProgress,
  Paper,
  Step,
  StepButton,
  Stepper,
  ThemeProvider,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { createContext, memo, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Controller,
  FormProvider,
  useFieldArray,
  useForm,
  useFormContext,
  useFormState,
  useWatch,
  type FieldErrors,
} from 'react-hook-form';
import {
  buildDefaultValues,
  buildFieldIndex,
  buildRowDefaults,
  conditionDependencies,
  getByPath,
  isInputField,
  isRepeatable,
  isVisible,
  sanitizeValues,
  type Condition,
  type FieldIndexEntry,
  type FormDefinition,
  type FormField,
  type FormPage,
  type FormSection,
  type FormValues,
} from '@formsmith/shared';
import { createFormTheme } from '../../theme/theme';
import { FieldControl } from './FieldControl';
import { createResolver, toFieldErrors } from './resolver';

export type RenderableForm = Pick<FormDefinition, 'title' | 'description' | 'pages' | 'settings'>;

export interface SubmitResult {
  /** Field errors returned by the server, keyed by value path. */
  fieldErrors?: Record<string, string>;
  error?: string;
}

interface FormRendererProps {
  form: RenderableForm;
  onSubmit: (values: FormValues) => Promise<SubmitResult | void>;
  showHeader?: boolean;
  /** Shown under the submit button, e.g. for draft previews. */
  footerNote?: ReactNode;
}

interface Ctx {
  index: Map<string, FieldIndexEntry>;
  variant: RenderableForm['settings']['theme']['inputVariant'];
}
const RendererContext = createContext<Ctx>(null!);

interface RowScope {
  key: string;
  path: string;
}

// ── conditional visibility ──────────────────────────────────────────────────

function WatchedGate({ condition, row, deps, children }: { condition: Condition; row?: RowScope; deps: string[]; children: ReactNode }) {
  const { index } = use(RendererContext);
  const { control } = useFormContext<FormValues>();
  const watched = useWatch({ control, name: deps }) as unknown[];
  const getter = (fieldId: string) => {
    const entry = index.get(fieldId);
    if (!entry) return undefined;
    const path = entry.repeatKey ? (row && row.key === entry.repeatKey ? `${row.path}.${entry.field.name}` : '') : entry.field.name;
    const i = deps.indexOf(path);
    return i === -1 ? undefined : watched[i];
  };
  const visible = isVisible(condition, getter);
  return (
    <Collapse in={visible} unmountOnExit timeout={180}>
      {children}
    </Collapse>
  );
}

/** Subscribes only to the values a condition depends on, so typing elsewhere doesn't re-render it. */
function Gate({ condition, row, children }: { condition?: Condition; row?: RowScope; children: ReactNode }) {
  const { index } = use(RendererContext);
  const deps = useMemo(() => conditionDependencies(condition, index, row), [condition, index, row]);
  if (!condition || !condition.rules.some((r) => r.fieldId)) return <>{children}</>;
  // Every rule points at a deleted field / another repeatable section: treat as "no value".
  if (!deps.length) return isVisible(condition, () => undefined) ? <>{children}</> : null;
  return (
    <WatchedGate key={deps.join('|')} condition={condition} row={row} deps={deps}>
      {children}
    </WatchedGate>
  );
}

// ── fields & sections ───────────────────────────────────────────────────────

const FieldSlot = memo(function FieldSlot({ field, row }: { field: FormField; row?: RowScope }) {
  const { variant } = use(RendererContext);
  const { control } = useFormContext<FormValues>();
  const path = row ? `${row.path}.${field.name}` : field.name;

  const content = isInputField(field) ? (
    <Controller
      name={path}
      control={control}
      render={({ field: f, fieldState }) => (
        <FieldControl
          field={field}
          value={f.value}
          onChange={f.onChange}
          onBlur={f.onBlur}
          inputRef={f.ref}
          error={fieldState.error?.message}
          variant={variant}
        />
      )}
    />
  ) : (
    <FieldControl field={field} value={undefined} onChange={() => {}} variant={variant} />
  );

  return (
    <Box sx={{ gridColumn: `span ${field.width}`, '@container (max-width: 560px)': { gridColumn: 'span 12' }, minWidth: 0 }}>
      <Gate condition={field.condition} row={row}>
        {content}
      </Gate>
    </Box>
  );
});

export function FieldGrid({ children }: { children: ReactNode }) {
  return <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', columnGap: 2.5, rowGap: 2.75 }}>{children}</Box>;
}

function SectionHeader({ section }: { section: FormSection }) {
  if (!section.title && !section.description) return null;
  return (
    <Box sx={{ mb: 2.5 }}>
      {section.title && (
        <Typography variant="h6" component="h2" sx={{ fontSize: 18 }}>
          {section.title}
        </Typography>
      )}
      {section.description && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: 'pre-wrap' }}>
          {section.description}
        </Typography>
      )}
    </Box>
  );
}

function RepeatableSection({ section }: { section: FormSection }) {
  const { control } = useFormContext<FormValues>();
  const { fields, append, remove } = useFieldArray({ control, name: section.name as never });
  const { errors } = useFormState({ control, name: section.name });
  const repeat = section.repeat!;
  const rootError = (getByPath(errors, `${section.name}.root`) as { message?: string } | undefined)?.message;
  const rows = useMemo(
    () => fields.map((f, i) => ({ id: f.id, scope: { key: section.name, path: `${section.name}.${i}` } })),
    [fields, section.name],
  );

  return (
    <>
      <SectionHeader section={section} />
      <Box sx={{ display: 'grid', gap: 2 }}>
        {rows.map((row, i) => (
          <Box
            key={row.id}
            sx={(t) => ({
              position: 'relative',
              p: 2.5,
              pt: 2,
              borderRadius: `${t.shape.borderRadius}px`,
              border: `1px solid ${t.palette.divider}`,
              bgcolor: alpha(t.palette.primary.main, t.palette.mode === 'dark' ? 0.05 : 0.025),
              animation: 'fs-fade-up .25s ease both',
            })}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1.75 }}>
              <Typography variant="overline" color="primary" sx={{ flex: 1, lineHeight: 1.6 }}>
                {repeat.itemLabel || 'Item'} {i + 1}
              </Typography>
              <Tooltip title={fields.length <= repeat.minItems ? `At least ${repeat.minItems} required` : 'Remove'}>
                <span>
                  <IconButton
                    size="small"
                    onClick={() => remove(i)}
                    disabled={fields.length <= Math.max(repeat.minItems, 0)}
                    aria-label={`Remove ${repeat.itemLabel} ${i + 1}`}
                  >
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </Box>
            <FieldGrid>
              {section.fields.map((field) => (
                <FieldSlot key={field.id} field={field} row={row.scope} />
              ))}
            </FieldGrid>
          </Box>
        ))}
      </Box>
      {rootError && (
        <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>
          {rootError}
        </Typography>
      )}
      <Button
        startIcon={<Add />}
        variant="outlined"
        sx={{ mt: 2, borderStyle: 'dashed' }}
        disabled={fields.length >= repeat.maxItems}
        onClick={() => append(buildRowDefaults(section) as never)}
      >
        {repeat.addLabel || 'Add another'}
      </Button>
    </>
  );
}

const SectionBlock = memo(function SectionBlock({ section }: { section: FormSection }) {
  return (
    <Gate condition={section.condition}>
      <Box component="section" sx={{ '& + &': { mt: 0 } }}>
        {isRepeatable(section) ? (
          <RepeatableSection section={section} />
        ) : (
          <>
            <SectionHeader section={section} />
            <FieldGrid>
              {section.fields.map((field) => (
                <FieldSlot key={field.id} field={field} />
              ))}
            </FieldGrid>
          </>
        )}
      </Box>
    </Gate>
  );
});

function PageBody({ page }: { page: FormPage }) {
  return (
    <Box sx={{ display: 'grid', gap: 4.5 }}>
      {page.sections.map((s) => (
        <SectionBlock key={s.id} section={s} />
      ))}
    </Box>
  );
}

// ── step header ─────────────────────────────────────────────────────────────

function StepHeader({
  pages,
  active,
  maxReached,
  onJump,
  variant,
}: {
  pages: FormPage[];
  active: number;
  maxReached: number;
  onJump: (i: number) => void;
  variant: 'steps' | 'progress';
}) {
  if (variant === 'progress' || pages.length > 5) {
    const pct = ((active + 1) / pages.length) * 100;
    return (
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'primary.main', letterSpacing: '.04em' }}>
            STEP {active + 1} OF {pages.length}
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            {Math.round(pct)}%
          </Typography>
        </Box>
        <LinearProgress
          variant="determinate"
          value={pct}
          sx={{ height: 8, borderRadius: '8px', '& .MuiLinearProgress-bar': { borderRadius: '8px' } }}
        />
      </Box>
    );
  }
  return (
    <Stepper nonLinear activeStep={active} alternativeLabel sx={{ mb: 4.5, mx: -1 }}>
      {pages.map((p, i) => (
        <Step key={p.id} completed={i < active}>
          <StepButton
            onClick={() => onJump(i)}
            disabled={i > maxReached}
            sx={{ '& .MuiStepLabel-label': { fontWeight: 600, fontSize: 13, mt: '6px !important' } }}
          >
            {p.title || `Step ${i + 1}`}
          </StepButton>
        </Step>
      ))}
    </Stepper>
  );
}

// ── success ─────────────────────────────────────────────────────────────────

function Success({ title, message, onReset }: { title: string; message: string; onReset: () => void }) {
  return (
    <Box sx={{ textAlign: 'center', py: { xs: 5, sm: 7 }, animation: 'fs-fade-up .35s ease both' }}>
      <Box
        sx={(t) => ({
          width: 76,
          height: 76,
          mx: 'auto',
          mb: 3,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          backgroundImage: `linear-gradient(135deg, ${t.palette.primary.light}, ${t.palette.primary.dark})`,
          boxShadow: `0 16px 40px -12px ${alpha(t.palette.primary.main, 0.7)}`,
          animation: 'fs-pop .5s cubic-bezier(.2,.9,.3,1.3) both',
        })}
      >
        <Check sx={{ fontSize: 40 }} />
      </Box>
      <Typography variant="h4" sx={{ mb: 1 }}>
        {title}
      </Typography>
      <Typography color="text.secondary" sx={{ maxWidth: 420, mx: 'auto', mb: 4, whiteSpace: 'pre-wrap' }}>
        {message}
      </Typography>
      <Button variant="outlined" onClick={onReset}>
        Submit another response
      </Button>
    </Box>
  );
}

// ── renderer ────────────────────────────────────────────────────────────────

function stepPaths(page: FormPage): string[] {
  return page.sections.flatMap((s) => (isRepeatable(s) ? [s.name] : s.fields.filter(isInputField).map((f) => f.name)));
}

/** Leaf value paths for a step. Repeatable rows are expanded (react-hook-form validates leaves, not array roots). */
function stepLeafPaths(page: FormPage, values: FormValues): string[] {
  return page.sections.flatMap((s) => {
    const inputs = s.fields.filter(isInputField);
    if (!isRepeatable(s)) return inputs.map((f) => f.name);
    const rows = Array.isArray(values[s.name]) ? (values[s.name] as unknown[]) : [];
    return [`${s.name}.root`, ...rows.flatMap((_, i) => inputs.map((f) => `${s.name}.${i}.${f.name}`))];
  });
}

function firstErrorPage(pages: FormPage[], errors: FieldErrors<FormValues> | Record<string, string>): number {
  return pages.findIndex((p) => stepPaths(p).some((path) => getByPath(errors, path) !== undefined || path in errors));
}

function RendererInner({ form, onSubmit, showHeader = true, footerNote }: FormRendererProps) {
  const { settings } = form;
  const multistep = settings.layout === 'multistep' && form.pages.length > 1;
  const index = useMemo(() => buildFieldIndex(form), [form]);
  const resolver = useMemo(() => createResolver(form), [form]);
  const defaultValues = useMemo(() => buildDefaultValues(form), [form]);
  const methods = useForm<FormValues>({ defaultValues, resolver, mode: 'onTouched', reValidateMode: 'onChange' });
  const { handleSubmit, trigger, setError, reset, formState } = methods;

  const [step, setStep] = useState(0);
  const [maxReached, setMaxReached] = useState(0);
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState<string>();
  const topRef = useRef<HTMLDivElement>(null);

  const goTo = useCallback((i: number) => {
    setStep(i);
    setMaxReached((m) => Math.max(m, i));
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const submit = handleSubmit(
    async (values) => {
      setSubmitError(undefined);
      const result = await onSubmit(sanitizeValues(form, values));
      if (result?.fieldErrors) {
        const nested = toFieldErrors(result.fieldErrors);
        for (const [path, message] of Object.entries(result.fieldErrors)) setError(path, { type: 'server', message });
        if (multistep) {
          const p = firstErrorPage(form.pages, nested);
          if (p !== -1) goTo(p);
        }
        return;
      }
      if (result?.error) {
        setSubmitError(result.error);
        return;
      }
      setDone(true);
      topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    (errors) => {
      if (multistep) {
        const p = firstErrorPage(form.pages, errors);
        if (p !== -1 && p !== step) goTo(p);
      }
    },
  );

  const next = async () => {
    const ok = await trigger(stepLeafPaths(form.pages[step], methods.getValues()), { shouldFocus: true });
    if (ok) goTo(step + 1);
  };

  const ctx = useMemo<Ctx>(() => ({ index, variant: settings.theme.inputVariant }), [index, settings.theme.inputVariant]);
  const isLast = !multistep || step === form.pages.length - 1;

  if (done) {
    return (
      <div ref={topRef}>
        <Success
          title={settings.successTitle}
          message={settings.successMessage}
          onReset={() => {
            reset(defaultValues);
            setStep(0);
            setMaxReached(0);
            setDone(false);
          }}
        />
      </div>
    );
  }

  return (
    <RendererContext value={ctx}>
      <FormProvider {...methods}>
        <Box ref={topRef} component="form" noValidate onSubmit={submit} sx={{ containerType: 'inline-size', scrollMarginTop: 24 }}>
          {showHeader && (
            <Box sx={{ mb: 4 }}>
              <Typography variant="h4" component="h1" sx={{ fontSize: { xs: 26, sm: 32 } }}>
                {form.title}
              </Typography>
              {form.description && (
                <Typography color="text.secondary" sx={{ mt: 1, whiteSpace: 'pre-wrap', lineHeight: 1.65 }}>
                  {form.description}
                </Typography>
              )}
            </Box>
          )}

          {multistep && settings.showProgress && (
            <StepHeader pages={form.pages} active={step} maxReached={maxReached} onJump={goTo} variant={settings.stepper} />
          )}

          {multistep ? (
            <Box key={form.pages[step].id} sx={{ animation: 'fs-fade-up .28s ease both' }}>
              {(form.pages[step].title || form.pages[step].description) && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h5" component="h2">
                    {form.pages[step].title}
                  </Typography>
                  {form.pages[step].description && (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {form.pages[step].description}
                    </Typography>
                  )}
                </Box>
              )}
              <PageBody page={form.pages[step]} />
            </Box>
          ) : (
            <Box sx={{ display: 'grid', gap: 5 }}>
              {form.pages.map((p, i) => (
                <Box key={p.id}>
                  {form.pages.length > 1 && (
                    <Typography variant="overline" color="primary" sx={{ display: 'block', mb: 1 }}>
                      {p.title || `Part ${i + 1}`}
                    </Typography>
                  )}
                  <PageBody page={p} />
                </Box>
              ))}
            </Box>
          )}

          {submitError && (
            <Alert severity="error" sx={{ mt: 3 }} onClose={() => setSubmitError(undefined)}>
              {submitError}
            </Alert>
          )}

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 5, pt: 3, borderTop: 1, borderColor: 'divider' }}>
            {multistep && step > 0 && (
              <Button startIcon={<ArrowBack />} onClick={() => goTo(step - 1)} color="inherit">
                Back
              </Button>
            )}
            <Box sx={{ flex: 1 }} />
            {isLast ? (
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={formState.isSubmitting}
                endIcon={formState.isSubmitting ? <CircularProgress size={16} color="inherit" /> : <Check />}
                sx={{ minWidth: 150 }}
              >
                {settings.submitLabel || 'Submit'}
              </Button>
            ) : (
              <Button variant="contained" size="large" endIcon={<ArrowForward />} onClick={next} sx={{ minWidth: 130 }}>
                Next
              </Button>
            )}
          </Box>
          {footerNote && <Box sx={{ mt: 2 }}>{footerNote}</Box>}
        </Box>
      </FormProvider>
    </RendererContext>
  );
}

/** Renders a form definition with its own theme. Remount (via `key`) when the definition changes. */
export function FormRenderer(props: FormRendererProps) {
  const outer = useTheme();
  const t = props.form.settings.theme;
  const theme = useMemo(() => createFormTheme(outer.palette.mode, t), [outer.palette.mode, t]);
  return (
    <ThemeProvider theme={theme}>
      <RendererInner {...props} />
    </ThemeProvider>
  );
}

/** Card shell used by the public page and the builder preview. */
export function FormCard({ children, compact }: { children: ReactNode; compact?: boolean }) {
  return (
    <Paper
      sx={(t) => ({
        p: compact ? { xs: 2.5, sm: 3 } : { xs: 3, sm: 5 },
        borderRadius: `${Number(t.shape.borderRadius) + 8}px`,
        border: `1px solid ${t.palette.divider}`,
        bgcolor: alpha(t.palette.background.paper, t.palette.mode === 'dark' ? 0.78 : 0.88),
        backdropFilter: 'blur(18px) saturate(140%)',
        boxShadow: t.palette.mode === 'dark' ? '0 30px 80px -30px rgba(0,0,0,.7)' : '0 30px 80px -30px rgba(40,30,120,.25)',
      })}
    >
      {children}
    </Paper>
  );
}
