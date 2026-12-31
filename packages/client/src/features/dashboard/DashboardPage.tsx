import Add from '@mui/icons-material/Add';
import ContentCopy from '@mui/icons-material/ContentCopy';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import Edit from '@mui/icons-material/Edit';
import Inbox from '@mui/icons-material/Inbox';
import MoreHoriz from '@mui/icons-material/MoreHoriz';
import OpenInNew from '@mui/icons-material/OpenInNew';
import ViewCarousel from '@mui/icons-material/ViewCarousel';
import ViewDay from '@mui/icons-material/ViewDay';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Card,
  Chip,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useState, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import type { FormInput, FormSummary } from '@formsmith/shared';
import { api } from '../../api/client';
import { useAsync } from '../../api/useAsync';
import { ColorModeToggle, Logo, gradientText } from '../../components/Brand';
import { createBlankForm } from '../../lib/factory';
import { timeAgo } from '../../lib/format';
import { TEMPLATES } from '../../lib/templates';

function StarterCard({
  title,
  hint,
  icon,
  color,
  onClick,
  busy,
}: {
  title: string;
  hint: string;
  icon: ReactNode;
  color: string;
  onClick: () => void;
  busy: boolean;
}) {
  return (
    <ButtonBase
      onClick={onClick}
      disabled={busy}
      sx={(t) => ({
        flexDirection: 'column',
        alignItems: 'flex-start',
        textAlign: 'left',
        p: 2.25,
        borderRadius: '16px',
        border: `1px solid ${t.palette.divider}`,
        bgcolor: alpha(t.palette.background.paper, 0.6),
        backdropFilter: 'blur(10px)',
        position: 'relative',
        overflow: 'hidden',
        minHeight: 140,
        transition: 'transform .18s cubic-bezier(.2,.8,.2,1), box-shadow .18s, border-color .18s',
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 'auto -30% -60% auto',
          width: 160,
          height: 160,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${alpha(color, 0.35)}, transparent 70%)`,
          transition: 'transform .3s',
        },
        '&:hover': {
          transform: 'translateY(-3px)',
          borderColor: alpha(color, 0.5),
          boxShadow: `0 20px 40px -20px ${alpha(color, 0.6)}`,
          '&::after': { transform: 'scale(1.3)' },
        },
      })}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: '10px',
          display: 'grid',
          placeItems: 'center',
          bgcolor: alpha(color, 0.15),
          color,
          mb: 1.75,
        }}
      >
        {icon}
      </Box>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.25 }}>
        {title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, lineHeight: 1.4 }}>
        {hint}
      </Typography>
    </ButtonBase>
  );
}

function Thumbnail({ form }: { form: FormSummary }) {
  const c = form.primaryColor;
  return (
    <Box
      sx={(t) => ({
        height: 112,
        position: 'relative',
        overflow: 'hidden',
        background: `linear-gradient(135deg, ${alpha(c, 0.32)}, ${alpha(c, 0.06)} 70%)`,
        borderBottom: `1px solid ${t.palette.divider}`,
      })}
    >
      <Box
        sx={(t) => ({
          position: 'absolute',
          left: 20,
          right: 20,
          top: 18,
          bottom: -8,
          borderRadius: '8px',
          bgcolor: alpha(t.palette.background.paper, 0.9),
          boxShadow: '0 10px 30px -12px rgba(0,0,0,.35)',
          p: 1.5,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 0.9,
          alignContent: 'start',
          transition: 'transform .25s cubic-bezier(.2,.8,.2,1)',
          '.fs-form-card:hover &': { transform: 'translateY(-4px)' },
        })}
      >
        <Box sx={{ gridColumn: 'span 2', height: 7, width: '55%', borderRadius: '16px', bgcolor: alpha(c, 0.7) }} />
        {Array.from({ length: Math.min(4, Math.max(2, form.fieldCount)) }).map((_, i) => (
          <Box
            key={i}
            sx={(t) => ({
              height: 14,
              borderRadius: '4px',
              border: `1px solid ${alpha(t.palette.text.primary, 0.12)}`,
              gridColumn: i === 2 ? 'span 2' : undefined,
            })}
          />
        ))}
      </Box>
      {form.layout === 'multistep' && (
        <Stack direction="row" sx={{ position: 'absolute', top: 8, right: 10, gap: 0.5 }}>
          {Array.from({ length: Math.min(form.pageCount, 6) }).map((_, i) => (
            <Box key={i} sx={{ width: i === 0 ? 14 : 6, height: 6, borderRadius: '12px', bgcolor: alpha(c, i === 0 ? 0.9 : 0.4) }} />
          ))}
        </Stack>
      )}
    </Box>
  );
}

function FormTile({ form, onDuplicate, onDelete }: { form: FormSummary; onDuplicate: () => void; onDelete: () => void }) {
  const navigate = useNavigate();
  const [menuEl, setMenuEl] = useState<HTMLElement | null>(null);
  return (
    <Card
      className="fs-form-card"
      sx={(t) => ({
        borderRadius: '16px',
        overflow: 'hidden',
        bgcolor: alpha(t.palette.background.paper, 0.7),
        backdropFilter: 'blur(10px)',
        transition: 'transform .18s, box-shadow .18s, border-color .18s',
        animation: 'fs-fade-up .3s ease both',
        '&:hover': {
          transform: 'translateY(-2px)',
          boxShadow: `0 24px 50px -28px ${alpha(form.primaryColor, 0.8)}`,
          borderColor: alpha(form.primaryColor, 0.4),
        },
      })}
    >
      <ButtonBase component={RouterLink} to={`/builder/${form.id}`} sx={{ display: 'block', width: '100%', textAlign: 'left' }}>
        <Thumbnail form={form} />
      </ButtonBase>
      <Box sx={{ p: 2, pt: 1.75 }}>
        <Stack direction="row" sx={{ alignItems: 'flex-start', gap: 1 }}>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" noWrap sx={{ fontWeight: 700 }}>
              {form.title}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Edited {timeAgo(form.updatedAt)}
            </Typography>
          </Box>
          <IconButton size="small" onClick={(e) => setMenuEl(e.currentTarget)} aria-label="Form actions">
            <MoreHoriz fontSize="small" />
          </IconButton>
        </Stack>
        <Stack direction="row" sx={{ gap: 0.75, mt: 1.5, flexWrap: 'wrap' }}>
          <Chip
            size="small"
            label={form.status === 'published' ? 'Live' : 'Draft'}
            color={form.status === 'published' ? 'success' : 'default'}
            variant={form.status === 'published' ? 'filled' : 'outlined'}
            sx={{ height: 22, fontSize: 11 }}
          />
          <Chip
            size="small"
            variant="outlined"
            icon={
              form.layout === 'multistep' ? (
                <ViewCarousel sx={{ fontSize: '14px !important' }} />
              ) : (
                <ViewDay sx={{ fontSize: '14px !important' }} />
              )
            }
            label={form.layout === 'multistep' ? `${form.pageCount} steps` : 'Single page'}
            sx={{ height: 22, fontSize: 11 }}
          />
          <Chip size="small" variant="outlined" label={`${form.fieldCount} fields`} sx={{ height: 22, fontSize: 11 }} />
          <Chip
            size="small"
            variant="outlined"
            icon={<Inbox sx={{ fontSize: '14px !important' }} />}
            label={form.submissionCount}
            clickable
            component={RouterLink}
            to={`/forms/${form.id}/responses`}
            sx={{ height: 22, fontSize: 11 }}
          />
        </Stack>
      </Box>
      <Menu anchorEl={menuEl} open={!!menuEl} onClose={() => setMenuEl(null)} onClick={() => setMenuEl(null)}>
        <MenuItem onClick={() => navigate(`/builder/${form.id}`)}>
          <ListItemIcon>
            <Edit fontSize="small" />
          </ListItemIcon>
          <ListItemText>Edit</ListItemText>
        </MenuItem>
        <MenuItem component={RouterLink} to={`/f/${form.id}`} target="_blank">
          <ListItemIcon>
            <OpenInNew fontSize="small" />
          </ListItemIcon>
          <ListItemText>Open form</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => navigate(`/forms/${form.id}/responses`)}>
          <ListItemIcon>
            <Inbox fontSize="small" />
          </ListItemIcon>
          <ListItemText>Responses</ListItemText>
        </MenuItem>
        <MenuItem onClick={onDuplicate}>
          <ListItemIcon>
            <ContentCopy fontSize="small" />
          </ListItemIcon>
          <ListItemText>Duplicate</ListItemText>
        </MenuItem>
        <MenuItem onClick={onDelete} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <DeleteOutline fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </Menu>
    </Card>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const forms = useAsync(() => api.listForms(), []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState<FormSummary | null>(null);

  const create = async (input: FormInput) => {
    setBusy(true);
    setError(undefined);
    try {
      const form = await api.createForm(input);
      navigate(`/builder/${form.id}`);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  const totalResponses = forms.data?.reduce((n, f) => n + f.submissionCount, 0) ?? 0;

  return (
    <Box sx={{ minHeight: '100vh' }}>
      <Container maxWidth="lg" sx={{ py: 2.5 }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
          <Logo />
          <Box sx={{ flex: 1 }} />
          <ColorModeToggle />
          <Button variant="contained" startIcon={<Add />} onClick={() => create(createBlankForm('single'))} disabled={busy}>
            New form
          </Button>
        </Stack>

        {/* hero */}
        <Box sx={{ pt: { xs: 7, md: 10 }, pb: { xs: 5, md: 7 }, maxWidth: 760, animation: 'fs-fade-up .45s ease both' }}>
          <Chip
            label="Drag · drop · publish"
            size="small"
            sx={(t) => ({
              mb: 2.5,
              fontWeight: 700,
              bgcolor: alpha(t.palette.primary.main, 0.12),
              color: 'primary.main',
              border: `1px solid ${alpha(t.palette.primary.main, 0.3)}`,
            })}
          />
          <Typography variant="h2" component="h1" sx={{ fontSize: { xs: 40, sm: 56, md: 64 }, lineHeight: 1.02 }}>
            Forms that feel{' '}
            <Box component="span" sx={gradientText}>
              crafted
            </Box>
            ,<br />
            built in minutes.
          </Typography>
          <Typography variant="h6" color="text.secondary" sx={{ mt: 2.5, fontWeight: 450, maxWidth: 580, lineHeight: 1.55 }}>
            Compose single-page or multistep forms with sections, repeatable groups and conditional logic — then share a link and watch
            responses roll in.
          </Typography>
          {forms.data && forms.data.length > 0 && (
            <Stack direction="row" sx={{ gap: 4, mt: 4 }}>
              {[
                [forms.data.length, 'forms'],
                [forms.data.filter((f) => f.status === 'published').length, 'live'],
                [totalResponses, 'responses'],
              ].map(([n, label]) => (
                <Box key={label}>
                  <Typography variant="h4" sx={{ fontWeight: 800 }}>
                    {n}
                  </Typography>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}
                  >
                    {label}
                  </Typography>
                </Box>
              ))}
            </Stack>
          )}
        </Box>

        {(error || forms.error) && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error || forms.error?.message} — start everything with <code>npm run dev</code> from the project root.
          </Alert>
        )}

        {/* starters */}
        <Typography variant="overline" color="text.secondary">
          Start something new
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(3, 1fr)', md: 'repeat(6, 1fr)' },
            gap: 2,
            mt: 1.5,
            mb: 7,
          }}
        >
          <StarterCard
            title="Blank form"
            hint="One page with sections"
            icon={<ViewDay />}
            color="#7C6CFF"
            busy={busy}
            onClick={() => create(createBlankForm('single'))}
          />
          <StarterCard
            title="Blank multistep"
            hint="A wizard with steps"
            icon={<ViewCarousel />}
            color="#38BDF8"
            busy={busy}
            onClick={() => create(createBlankForm('multistep'))}
          />
          {TEMPLATES.map((t) => (
            <StarterCard
              key={t.id}
              title={t.name}
              hint={t.description}
              icon={<t.icon />}
              color={t.color}
              busy={busy}
              onClick={() => create(t.build())}
            />
          ))}
        </Box>

        {/* forms */}
        <Typography variant="overline" color="text.secondary">
          Your forms
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' },
            gap: 2.5,
            mt: 1.5,
            pb: 10,
          }}
        >
          {forms.loading &&
            !forms.data &&
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} variant="rounded" height={220} sx={{ borderRadius: '16px' }} />)}
          {forms.data?.map((f) => (
            <FormTile
              key={f.id}
              form={f}
              onDuplicate={async () => {
                await api.duplicateForm(f.id);
                forms.reload();
              }}
              onDelete={() => setConfirm(f)}
            />
          ))}
          {forms.data?.length === 0 && (
            <Box
              sx={(t) => ({
                gridColumn: '1 / -1',
                textAlign: 'center',
                py: 8,
                borderRadius: '16px',
                border: `1.5px dashed ${t.palette.divider}`,
              })}
            >
              <Typography variant="h6">No forms yet</Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                Pick a starter above — templates are a great way to see what’s possible.
              </Typography>
            </Box>
          )}
        </Box>
      </Container>

      <Dialog open={!!confirm} onClose={() => setConfirm(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Delete “{confirm?.title}”?</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            The form and its {confirm?.submissionCount ?? 0} response{confirm?.submissionCount === 1 ? '' : 's'} will be permanently
            deleted.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" onClick={() => setConfirm(null)}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={async () => {
              const id = confirm!.id;
              setConfirm(null);
              forms.setData((list) => list?.filter((x) => x.id !== id));
              await api.deleteForm(id).catch(() => forms.reload());
            }}
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
