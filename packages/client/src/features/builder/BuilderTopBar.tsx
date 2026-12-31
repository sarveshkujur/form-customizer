import ArrowBack from '@mui/icons-material/ArrowBack';
import CheckCircle from '@mui/icons-material/CheckCircle';
import CloudOff from '@mui/icons-material/CloudOff';
import ContentCopy from '@mui/icons-material/ContentCopy';
import Download from '@mui/icons-material/Download';
import Edit from '@mui/icons-material/Edit';
import Inbox from '@mui/icons-material/Inbox';
import MoreVert from '@mui/icons-material/MoreVert';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Redo from '@mui/icons-material/Redo';
import RocketLaunch from '@mui/icons-material/RocketLaunch';
import Tune from '@mui/icons-material/Tune';
import Undo from '@mui/icons-material/Undo';
import Upload from '@mui/icons-material/Upload';
import Visibility from '@mui/icons-material/Visibility';
import Widgets from '@mui/icons-material/Widgets';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  InputBase,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Snackbar,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useRef, useState, type FocusEvent } from 'react';
import { Link as RouterLink } from 'react-router';
import { safeParseFormInput } from '@formsmith/shared';
import { toInput } from '../../api/client';
import { ColorModeToggle, LogoMark } from '../../components/Brand';
import { useBuilder } from './store';

function SaveIndicator() {
  const state = useBuilder((s) => s.saveState);
  const error = useBuilder((s) => s.saveError);
  if (state === 'saving')
    return (
      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.75, color: 'text.secondary' }}>
        <CircularProgress size={12} color="inherit" />
        <Typography variant="caption">Saving…</Typography>
      </Stack>
    );
  if (state === 'error')
    return (
      <Tooltip title={error ?? ''}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, color: 'error.main' }}>
          <CloudOff sx={{ fontSize: 15 }} />
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            Not saved
          </Typography>
        </Stack>
      </Tooltip>
    );
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, color: 'text.secondary' }}>
      <CheckCircle sx={{ fontSize: 14, color: 'success.main' }} />
      <Typography variant="caption">Saved</Typography>
    </Stack>
  );
}

export function BuilderTopBar({
  saveNow,
  onTogglePanel,
}: {
  saveNow: () => Promise<boolean>;
  onTogglePanel?: (p: 'palette' | 'inspector') => void;
}) {
  const form = useBuilder((s) => s.form)!;
  const mode = useBuilder((s) => s.mode);
  const canUndo = useBuilder((s) => s.past.length > 0);
  const canRedo = useBuilder((s) => s.future.length > 0);
  const { update, undo, redo, setMode } = useBuilder.getState();
  const [moreEl, setMoreEl] = useState<HTMLElement | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [toast, setToast] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  const publicUrl = `${window.location.origin}/f/${form.id}`;
  const published = form.status === 'published';

  const publish = async () => {
    if (!published) update((f) => void (f.status = 'published'));
    const ok = await saveNow();
    if (ok) setShareOpen(true);
    else setToast('Fix the save error before publishing');
  };

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(toInput(form), null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${form.title.replace(/[^\w-]+/g, '-').toLowerCase() || 'form'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importJson = async (file: File) => {
    try {
      const parsed = safeParseFormInput(JSON.parse(await file.text()));
      if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Invalid file');
      update((f) => {
        Object.assign(f, parsed.data);
      });
      // Reset selection so it doesn't point at elements that no longer exist (import is undoable).
      useBuilder.setState({ selection: { kind: 'form' }, activePageId: parsed.data.pages[0].id });
      setToast('Form imported');
    } catch (e) {
      setToast(`Couldn't import: ${(e as Error).message}`);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard?.writeText(publicUrl);
    setToast('Link copied');
  };

  return (
    <Box
      component="header"
      sx={(t) => ({
        height: 60,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1.5,
        borderBottom: `1px solid ${t.palette.divider}`,
        bgcolor: alpha(t.palette.background.paper, 0.7),
        backdropFilter: 'blur(16px)',
        position: 'relative',
        zIndex: 5,
      })}
    >
      <Tooltip title="All forms">
        <IconButton component={RouterLink} to="/" aria-label="Back to forms">
          <ArrowBack fontSize="small" />
        </IconButton>
      </Tooltip>
      <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
        <LogoMark size={26} />
      </Box>
      <Box sx={{ minWidth: 0, flex: { xs: 1, md: '0 1 320px' }, ml: 0.5 }}>
        <InputBase
          value={form.title}
          onChange={(e) => update((f) => void (f.title = e.target.value), 'form:title')}
          placeholder="Untitled form"
          fullWidth
          sx={(t) => ({
            fontWeight: 700,
            fontSize: 15,
            px: 1,
            borderRadius: '6px',
            '&:hover': { bgcolor: alpha(t.palette.text.primary, 0.05) },
            '&.Mui-focused': { bgcolor: alpha(t.palette.text.primary, 0.06) },
          })}
          slotProps={{ input: { 'aria-label': 'Form title' } }}
        />
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, px: 1, mt: -0.25 }}>
          <Chip
            size="small"
            label={published ? 'Published' : 'Draft'}
            color={published ? 'success' : 'default'}
            variant={published ? 'filled' : 'outlined'}
            sx={{ height: 18, fontSize: 10.5, '& .MuiChip-label': { px: 0.75 } }}
          />
          <SaveIndicator />
        </Stack>
      </Box>

      <Box sx={{ flex: 1, display: { xs: 'none', md: 'flex' }, justifyContent: 'center' }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={mode}
          onChange={(_, v) => v && setMode(v)}
          sx={(t) => ({
            bgcolor: alpha(t.palette.text.primary, 0.05),
            p: 0.4,
            borderRadius: '10px',
            '& .MuiToggleButton-root': { border: 0, borderRadius: '8px !important', px: 2, py: 0.6 },
            '& .Mui-selected': { bgcolor: `${t.palette.background.paper} !important`, boxShadow: '0 2px 8px rgba(0,0,0,.15)' },
          })}
        >
          <ToggleButton value="design">
            <Edit sx={{ fontSize: 16, mr: 0.75 }} /> Design
          </ToggleButton>
          <ToggleButton value="preview">
            <Visibility sx={{ fontSize: 16, mr: 0.75 }} /> Preview
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5 }}>
        {onTogglePanel && mode === 'design' && (
          <>
            <IconButton onClick={() => onTogglePanel('palette')} aria-label="Elements">
              <Widgets fontSize="small" />
            </IconButton>
            <IconButton onClick={() => onTogglePanel('inspector')} aria-label="Properties">
              <Tune fontSize="small" />
            </IconButton>
          </>
        )}
        <Box sx={{ display: { xs: 'none', sm: 'flex' } }}>
          <Tooltip title="Undo (Ctrl+Z)">
            <span>
              <IconButton onClick={undo} disabled={!canUndo || mode !== 'design'} aria-label="Undo">
                <Undo fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Redo (Ctrl+Shift+Z)">
            <span>
              <IconButton onClick={redo} disabled={!canRedo || mode !== 'design'} aria-label="Redo">
                <Redo fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        </Box>
        <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
          <ColorModeToggle />
        </Box>
        <IconButton onClick={(e) => setMoreEl(e.currentTarget)} aria-label="More">
          <MoreVert fontSize="small" />
        </IconButton>
        <Button variant="contained" startIcon={<RocketLaunch sx={{ fontSize: '17px !important' }} />} onClick={publish} sx={{ ml: 0.5 }}>
          {published ? 'Share' : 'Publish'}
        </Button>
      </Stack>

      <Menu anchorEl={moreEl} open={!!moreEl} onClose={() => setMoreEl(null)} onClick={() => setMoreEl(null)}>
        <MenuItem onClick={() => setMode(mode === 'design' ? 'preview' : 'design')} sx={{ display: { md: 'none' } }}>
          <ListItemIcon>
            <Visibility fontSize="small" />
          </ListItemIcon>
          <ListItemText>{mode === 'design' ? 'Preview' : 'Back to design'}</ListItemText>
        </MenuItem>
        <MenuItem component={RouterLink} to={`/f/${form.id}`} target="_blank">
          <ListItemIcon>
            <OpenInNew fontSize="small" />
          </ListItemIcon>
          <ListItemText>Open live form</ListItemText>
        </MenuItem>
        <MenuItem component={RouterLink} to={`/forms/${form.id}/responses`}>
          <ListItemIcon>
            <Inbox fontSize="small" />
          </ListItemIcon>
          <ListItemText>Responses</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={exportJson}>
          <ListItemIcon>
            <Download fontSize="small" />
          </ListItemIcon>
          <ListItemText>Export JSON</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => fileRef.current?.click()}>
          <ListItemIcon>
            <Upload fontSize="small" />
          </ListItemIcon>
          <ListItemText>Import JSON</ListItemText>
        </MenuItem>
        {published && <Divider />}
        {published && (
          <MenuItem onClick={() => update((f) => void (f.status = 'draft'))}>
            <ListItemIcon>
              <CloudOff fontSize="small" />
            </ListItemIcon>
            <ListItemText>Unpublish</ListItemText>
          </MenuItem>
        )}
      </Menu>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void importJson(f);
          e.target.value = '';
        }}
      />

      <Dialog open={shareOpen} onClose={() => setShareOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ pb: 1 }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}>
            <RocketLaunch color="primary" /> Your form is live
          </Stack>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Anyone with this link can fill it in. Edits you make keep saving automatically.
          </Typography>
          <TextField
            fullWidth
            size="small"
            value={publicUrl}
            slotProps={{
              htmlInput: { readOnly: true, onFocus: (e: FocusEvent<HTMLInputElement>) => e.target.select() },
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={copyLink} aria-label="Copy link">
                      <ContentCopy fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button color="inherit" component={RouterLink} to={`/forms/${form.id}/responses`}>
            View responses
          </Button>
          <Button variant="contained" endIcon={<OpenInNew />} href={publicUrl} target="_blank">
            Open form
          </Button>
        </DialogActions>
      </Dialog>
      <Snackbar
        open={!!toast}
        autoHideDuration={2500}
        onClose={() => setToast(undefined)}
        message={toast}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      />
    </Box>
  );
}
