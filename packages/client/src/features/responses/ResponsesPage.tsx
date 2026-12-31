import ArrowBack from '@mui/icons-material/ArrowBack';
import Close from '@mui/icons-material/Close';
import Download from '@mui/icons-material/Download';
import Edit from '@mui/icons-material/Edit';
import Inbox from '@mui/icons-material/Inbox';
import OpenInNew from '@mui/icons-material/OpenInNew';
import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  Container,
  Divider,
  Drawer,
  IconButton,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useMemo, useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  isInputField,
  isRepeatable,
  type FileMeta,
  type FormDefinition,
  type FormField,
  type FormSection,
  type Submission,
} from '@formsmith/shared';
import { api } from '../../api/client';
import { useAsync } from '../../api/useAsync';
import { ColorModeToggle } from '../../components/Brand';
import { formatDateTime } from '../../lib/format';

type Column = { kind: 'field'; field: FormField } | { kind: 'repeat'; section: FormSection };

function columnsOf(form: FormDefinition): Column[] {
  return form.pages.flatMap((p) =>
    p.sections.flatMap<Column>((s) =>
      isRepeatable(s) ? [{ kind: 'repeat', section: s }] : s.fields.filter(isInputField).map((field) => ({ kind: 'field', field })),
    ),
  );
}

function formatValue(field: FormField, value: unknown): string {
  if (value === undefined || value === null || value === '') return '';
  const label = (v: string) => field.options?.find((o) => o.value === v)?.label ?? v;
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) {
    if (field.type === 'file') return (value as FileMeta[]).map((f) => f.name).join(', ');
    return (value as string[]).map(label).join(', ');
  }
  if (field.type === 'select' || field.type === 'radio') return label(String(value));
  if (field.type === 'rating') return `${value} / ${field.props.maxRating ?? 5}`;
  return String(value);
}

function csvCell(s: string) {
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

async function exportCsv(form: FormDefinition) {
  const all: Submission[] = [];
  for (let page = 1; ; page++) {
    const res = await api.listSubmissions(form.id, page, 100);
    all.push(...res.items);
    if (all.length >= res.total || !res.items.length) break;
  }
  const cols = columnsOf(form);
  const header = ['Submitted at', ...cols.map((c) => (c.kind === 'field' ? c.field.label : c.section.title))];
  const rows = all.map((s) => [
    s.createdAt,
    ...cols.map((c) => {
      if (c.kind === 'field') return formatValue(c.field, s.data[c.field.name]);
      const rows = (s.data[c.section.name] as Record<string, unknown>[] | undefined) ?? [];
      return rows
        .map((r) =>
          c.section.fields
            .filter(isInputField)
            .map((f) => `${f.label}: ${formatValue(f, r[f.name])}`)
            .join('; '),
        )
        .join(' | ');
    }),
  ]);
  const csv = [header, ...rows].map((r) => r.map((x) => csvCell(String(x))).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' }));
  a.download = `${form.title.replace(/[^\w-]+/g, '-').toLowerCase()}-responses.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Detail({ form, submission, onClose }: { form: FormDefinition; submission: Submission | null; onClose: () => void }) {
  return (
    <Drawer anchor="right" open={!!submission} onClose={onClose} slotProps={{ paper: { sx: { width: 460, maxWidth: '100vw' } } }}>
      {submission && (
        <Box>
          <Stack direction="row" sx={{ alignItems: 'center', p: 2.5, pb: 2 }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h6">Response</Typography>
              <Typography variant="caption" color="text.secondary">
                {formatDateTime(submission.createdAt)} · form v{submission.formVersion}
              </Typography>
            </Box>
            <IconButton onClick={onClose} aria-label="Close">
              <Close />
            </IconButton>
          </Stack>
          <Divider />
          <Stack sx={{ p: 2.5, gap: 3 }}>
            {form.pages.map((page) =>
              page.sections.map((section) => {
                const inputs = section.fields.filter(isInputField);
                if (!inputs.length) return null;
                const rows = isRepeatable(section)
                  ? ((submission.data[section.name] as Record<string, unknown>[] | undefined) ?? [])
                  : [submission.data];
                return (
                  <Box key={section.id}>
                    <Typography variant="overline" color="primary">
                      {section.title}
                    </Typography>
                    {rows.map((row, i) => (
                      <Box
                        key={i}
                        sx={(t) =>
                          isRepeatable(section) ? { mt: 1, p: 1.5, borderRadius: '8px', border: `1px solid ${t.palette.divider}` } : {}
                        }
                      >
                        {isRepeatable(section) && (
                          <Typography variant="caption" sx={{ fontWeight: 700 }}>
                            {section.repeat?.itemLabel} {i + 1}
                          </Typography>
                        )}
                        {inputs.map((f) => {
                          const v = formatValue(f, row[f.name]);
                          return (
                            <Box key={f.id} sx={{ py: 0.75 }}>
                              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                                {f.label}
                              </Typography>
                              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', color: v ? 'text.primary' : 'text.disabled' }}>
                                {v || '—'}
                              </Typography>
                            </Box>
                          );
                        })}
                      </Box>
                    ))}
                  </Box>
                );
              }),
            )}
          </Stack>
        </Box>
      )}
    </Drawer>
  );
}

export default function ResponsesPage() {
  const { id = '' } = useParams();
  const [page, setPage] = useState(0);
  const [limit, setLimit] = useState(25);
  const [open, setOpen] = useState<Submission | null>(null);
  const [exporting, setExporting] = useState(false);
  const form = useAsync(() => api.getForm(id), [id]);
  const subs = useAsync(() => api.listSubmissions(id, page + 1, limit), [id, page, limit]);
  const columns = useMemo(() => (form.data ? columnsOf(form.data) : []), [form.data]);

  return (
    <Container maxWidth="xl" sx={{ py: 2.5, pb: 8 }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, mb: 4 }}>
        <IconButton component={RouterLink} to="/" aria-label="Back">
          <ArrowBack />
        </IconButton>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h5" noWrap>
            {form.data?.title ?? <Skeleton width={240} />}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {subs.data ? `${subs.data.total} response${subs.data.total === 1 ? '' : 's'}` : 'Loading…'}
          </Typography>
        </Box>
        <ColorModeToggle />
        <Button
          startIcon={<Edit />}
          component={RouterLink}
          to={`/builder/${id}`}
          color="inherit"
          sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
        >
          Edit
        </Button>
        <Button
          startIcon={<OpenInNew />}
          href={`/f/${id}`}
          target="_blank"
          color="inherit"
          sx={{ display: { xs: 'none', sm: 'inline-flex' } }}
        >
          Open
        </Button>
        <Button
          variant="contained"
          startIcon={<Download />}
          disabled={!form.data || !subs.data?.total || exporting}
          onClick={async () => {
            setExporting(true);
            await exportCsv(form.data!).finally(() => setExporting(false));
          }}
        >
          Export CSV
        </Button>
      </Stack>

      {(form.error || subs.error) && <Alert severity="error">{(form.error || subs.error)!.message}</Alert>}

      {form.data && subs.data && subs.data.total === 0 && (
        <Card sx={{ textAlign: 'center', py: 10, borderRadius: '16px', bgcolor: (t) => alpha(t.palette.background.paper, 0.6) }}>
          <Inbox sx={{ fontSize: 48, color: 'text.disabled' }} />
          <Typography variant="h6" sx={{ mt: 1 }}>
            No responses yet
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
            {form.data.status === 'published'
              ? 'Share the link to start collecting answers.'
              : 'Publish the form to start collecting answers.'}
          </Typography>
          <Button variant="outlined" href={`/f/${id}`} target="_blank" endIcon={<OpenInNew />}>
            Open form
          </Button>
        </Card>
      )}

      {form.data && subs.data && subs.data.total > 0 && (
        <Card sx={{ borderRadius: '16px', bgcolor: (t) => alpha(t.palette.background.paper, 0.75), backdropFilter: 'blur(10px)' }}>
          <TableContainer sx={{ maxHeight: 'calc(100vh - 230px)' }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>Submitted</TableCell>
                  {columns.map((c) => (
                    <TableCell
                      key={c.kind === 'field' ? c.field.id : c.section.id}
                      sx={{ fontWeight: 700, whiteSpace: 'nowrap', maxWidth: 240 }}
                    >
                      {c.kind === 'field' ? c.field.label : c.section.title}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {subs.data.items.map((s) => (
                  <TableRow key={s.id} hover onClick={() => setOpen(s)} sx={{ cursor: 'pointer' }}>
                    <TableCell sx={{ whiteSpace: 'nowrap', color: 'text.secondary' }}>{formatDateTime(s.createdAt)}</TableCell>
                    {columns.map((c) => {
                      if (c.kind === 'repeat') {
                        const n = ((s.data[c.section.name] as unknown[]) ?? []).length;
                        return (
                          <TableCell key={c.section.id}>
                            {n > 0 && (
                              <Chip
                                size="small"
                                label={`${n} ${(c.section.repeat?.itemLabel || 'item').toLowerCase()}${n === 1 ? '' : 's'}`}
                              />
                            )}
                          </TableCell>
                        );
                      }
                      const v = formatValue(c.field, s.data[c.field.name]);
                      return (
                        <TableCell
                          key={c.field.id}
                          sx={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                          title={v}
                        >
                          {v}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination
            component="div"
            count={subs.data.total}
            page={page}
            rowsPerPage={limit}
            rowsPerPageOptions={[10, 25, 50, 100]}
            onPageChange={(_, p) => setPage(p)}
            onRowsPerPageChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(0);
            }}
          />
        </Card>
      )}

      {form.data && <Detail form={form.data} submission={open} onClose={() => setOpen(null)} />}
    </Container>
  );
}
