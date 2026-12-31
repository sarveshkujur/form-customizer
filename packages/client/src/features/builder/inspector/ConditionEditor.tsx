import Add from '@mui/icons-material/Add';
import CallSplit from '@mui/icons-material/CallSplit';
import Close from '@mui/icons-material/Close';
import { Box, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useMemo } from 'react';
import {
  CONDITION_OPERATORS,
  buildFieldIndex,
  createId,
  isInputField,
  type Condition,
  type ConditionOperator,
  type ConditionRule,
  type FormField,
} from '@formsmith/shared';
import { FIELD_REGISTRY, hasOptions } from '../../../lib/fieldRegistry';
import { useBuilder } from '../store';
import { SwitchProp } from './inputs';

const OP_LABEL: Record<ConditionOperator, string> = {
  equals: 'is',
  notEquals: 'is not',
  contains: 'contains',
  notContains: 'does not contain',
  greaterThan: 'is greater than',
  lessThan: 'is less than',
  isEmpty: 'is empty',
  isNotEmpty: 'is filled in',
};

function operatorsFor(field?: FormField): ConditionOperator[] {
  if (!field) return [...CONDITION_OPERATORS];
  if (field.type === 'checkbox' || field.type === 'switch') return ['equals', 'isNotEmpty', 'isEmpty'];
  if (field.type === 'number' || field.type === 'slider' || field.type === 'rating')
    return ['equals', 'notEquals', 'greaterThan', 'lessThan', 'isEmpty', 'isNotEmpty'];
  if (field.type === 'multiselect' || field.type === 'checkboxGroup') return ['contains', 'notContains', 'isEmpty', 'isNotEmpty'];
  if (hasOptions(field.type)) return ['equals', 'notEquals', 'isEmpty', 'isNotEmpty'];
  return [...CONDITION_OPERATORS].filter((o) => o !== 'greaterThan' && o !== 'lessThan');
}

function ValueInput({ field, rule, onChange }: { field?: FormField; rule: ConditionRule; onChange: (v: string) => void }) {
  if (rule.operator === 'isEmpty' || rule.operator === 'isNotEmpty') return null;
  if (field && (field.type === 'checkbox' || field.type === 'switch')) {
    return (
      <TextField select size="small" fullWidth label="Value" value={rule.value ?? 'true'} onChange={(e) => onChange(e.target.value)}>
        <MenuItem value="true">Checked / on</MenuItem>
        <MenuItem value="false">Unchecked / off</MenuItem>
      </TextField>
    );
  }
  if (field && hasOptions(field.type)) {
    return (
      <TextField select size="small" fullWidth label="Value" value={rule.value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {(field.options ?? []).map((o) => (
          <MenuItem key={o.id} value={o.value}>
            {o.label}
          </MenuItem>
        ))}
      </TextField>
    );
  }
  const numeric = field && (field.type === 'number' || field.type === 'slider' || field.type === 'rating');
  return (
    <TextField
      size="small"
      fullWidth
      label="Value"
      type={numeric ? 'number' : 'text'}
      value={rule.value ?? ''}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

interface Props {
  condition?: Condition;
  onChange: (c: Condition | undefined) => void;
  /** Fields that may not be referenced (the target itself, or a section's own fields). */
  excludeIds: string[];
  /** For fields inside a repeatable section: siblings in that section may be referenced. */
  repeatKey?: string;
  subject: 'field' | 'section';
}

export function ConditionEditor({ condition, onChange, excludeIds, repeatKey, subject }: Props) {
  const form = useBuilder((s) => s.form)!;
  const index = useMemo(() => buildFieldIndex(form), [form]);
  const candidates = useMemo(
    () =>
      [...index.values()].filter(
        (e) => isInputField(e.field) && !excludeIds.includes(e.field.id) && (!e.repeatKey || e.repeatKey === repeatKey),
      ),
    [index, excludeIds, repeatKey],
  );

  const enabled = !!condition;
  const setRule = (id: string, patch: Partial<ConditionRule>) =>
    onChange({ ...condition!, rules: condition!.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)) });

  const newRule = (): ConditionRule => {
    const first = candidates[0]?.field;
    const op = operatorsFor(first)[0];
    return {
      id: createId(),
      fieldId: first?.id ?? '',
      operator: op,
      value: first?.options?.[0]?.value ?? (first?.type === 'checkbox' || first?.type === 'switch' ? 'true' : ''),
    };
  };

  return (
    <Stack sx={{ gap: 2 }}>
      <SwitchProp
        label="Conditional logic"
        checked={enabled}
        onChange={(on) => onChange(on ? { action: 'show', match: 'all', rules: [newRule()] } : undefined)}
        hint={`Show or hide this ${subject} based on other answers.`}
      />
      {enabled && candidates.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Add another input field first — rules compare against other answers.
        </Typography>
      )}
      {enabled && condition && (
        <>
          <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
            <TextField
              select
              size="small"
              value={condition.action}
              onChange={(e) => onChange({ ...condition, action: e.target.value as Condition['action'] })}
              sx={{ width: 100 }}
            >
              <MenuItem value="show">Show</MenuItem>
              <MenuItem value="hide">Hide</MenuItem>
            </TextField>
            <Typography variant="body2" color="text.secondary">
              when
            </Typography>
            <TextField
              select
              size="small"
              value={condition.match}
              onChange={(e) => onChange({ ...condition, match: e.target.value as Condition['match'] })}
              sx={{ width: 90 }}
            >
              <MenuItem value="all">all</MenuItem>
              <MenuItem value="any">any</MenuItem>
            </TextField>
            <Typography variant="body2" color="text.secondary">
              match
            </Typography>
          </Stack>

          {condition.rules.map((rule, i) => {
            const src = index.get(rule.fieldId)?.field;
            const ops = operatorsFor(src);
            return (
              <Box
                key={rule.id}
                sx={(t) => ({
                  position: 'relative',
                  p: 1.5,
                  pt: 3.5,
                  borderRadius: '8px',
                  border: `1px solid ${t.palette.divider}`,
                  bgcolor: alpha(t.palette.warning.main, 0.04),
                })}
              >
                <Typography
                  variant="caption"
                  sx={{
                    position: 'absolute',
                    top: 4,
                    left: 12,
                    fontWeight: 700,
                    color: 'warning.main',
                    fontSize: 10,
                    letterSpacing: '.06em',
                  }}
                >
                  <CallSplit sx={{ fontSize: 11, verticalAlign: '-1px', mr: 0.5 }} />
                  {i === 0 ? 'IF' : condition.match === 'all' ? 'AND' : 'OR'}
                </Typography>
                <IconButton
                  size="small"
                  sx={{ position: 'absolute', top: 2, right: 2 }}
                  onClick={() => {
                    const rules = condition.rules.filter((r) => r.id !== rule.id);
                    onChange(rules.length ? { ...condition, rules } : undefined);
                  }}
                  aria-label="Remove rule"
                >
                  <Close sx={{ fontSize: 15 }} />
                </IconButton>
                <Stack sx={{ gap: 1.25 }}>
                  <TextField
                    select
                    size="small"
                    fullWidth
                    label="Field"
                    value={src ? rule.fieldId : ''}
                    onChange={(e) => {
                      const f = index.get(e.target.value)?.field;
                      const op = operatorsFor(f).includes(rule.operator) ? rule.operator : operatorsFor(f)[0];
                      setRule(rule.id, {
                        fieldId: e.target.value,
                        operator: op,
                        value: f?.options?.[0]?.value ?? (f?.type === 'checkbox' || f?.type === 'switch' ? 'true' : ''),
                      });
                    }}
                    error={!src}
                    helperText={!src ? 'Pick a field' : undefined}
                  >
                    {candidates.map(({ field, page }) => {
                      const Icon = FIELD_REGISTRY[field.type].icon;
                      return (
                        <MenuItem key={field.id} value={field.id}>
                          <Icon sx={{ fontSize: 16, mr: 1, color: FIELD_REGISTRY[field.type].color }} />
                          <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {field.label || field.name}
                          </Box>
                          {form.pages.length > 1 && (
                            <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 'auto', pl: 1 }}>
                              {page.title}
                            </Typography>
                          )}
                        </MenuItem>
                      );
                    })}
                  </TextField>
                  <TextField
                    select
                    size="small"
                    fullWidth
                    label="Condition"
                    value={ops.includes(rule.operator) ? rule.operator : ops[0]}
                    onChange={(e) => setRule(rule.id, { operator: e.target.value as ConditionOperator })}
                  >
                    {ops.map((op) => (
                      <MenuItem key={op} value={op}>
                        {src && (src.type === 'checkbox' || src.type === 'switch') && op === 'isNotEmpty'
                          ? 'is checked'
                          : src && (src.type === 'checkbox' || src.type === 'switch') && op === 'isEmpty'
                            ? 'is not checked'
                            : OP_LABEL[op]}
                      </MenuItem>
                    ))}
                  </TextField>
                  <ValueInput field={src} rule={rule} onChange={(v) => setRule(rule.id, { value: v })} />
                </Stack>
              </Box>
            );
          })}
          <Button
            size="small"
            startIcon={<Add />}
            onClick={() => onChange({ ...condition, rules: [...condition.rules, newRule()] })}
            sx={{ alignSelf: 'flex-start' }}
            disabled={!candidates.length}
          >
            Add rule
          </Button>
        </>
      )}
    </Stack>
  );
}
