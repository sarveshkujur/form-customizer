import { Alert, Box, Button, CircularProgress, Drawer, useMediaQuery, useTheme } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { useEffect, useState, type ReactNode } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import { api } from '../../api/client';
import { BuilderTopBar } from './BuilderTopBar';
import { Canvas } from './canvas/Canvas';
import { BuilderDnd } from './canvas/dnd';
import { Inspector } from './inspector/Inspector';
import { Palette } from './palette/Palette';
import { PreviewPane } from './preview/PreviewPane';
import { useBuilder } from './store';
import { useAutosave, useBuilderShortcuts } from './useBuilderEffects';

function Panel({ side, width, children }: { side: 'left' | 'right'; width: number; children: ReactNode }) {
  return (
    <Box
      component="aside"
      sx={(t) => ({
        width,
        flexShrink: 0,
        height: '100%',
        overflow: 'hidden',
        bgcolor: alpha(t.palette.background.paper, t.palette.mode === 'dark' ? 0.6 : 0.75),
        backdropFilter: 'blur(14px)',
        [side === 'left' ? 'borderRight' : 'borderLeft']: `1px solid ${t.palette.divider}`,
      })}
    >
      {children}
    </Box>
  );
}

function Workspace() {
  const mode = useBuilder((s) => s.mode);
  const selectionId = useBuilder((s) => s.selection.id);
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('lg'));
  const medium = useMediaQuery(theme.breakpoints.up('md'));
  const [drawer, setDrawer] = useState<'palette' | 'inspector' | null>(null);
  const saveNow = useAutosave();
  useBuilderShortcuts(() => void saveNow());

  // On small screens, open the properties drawer when something gets selected.
  useEffect(() => {
    if (!wide && selectionId) setDrawer('inspector');
  }, [selectionId, wide]);

  return (
    <Box sx={{ height: '100dvh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <BuilderTopBar saveNow={saveNow} onTogglePanel={wide ? undefined : (p) => setDrawer((d) => (d === p ? null : p))} />
      {mode === 'preview' ? (
        <PreviewPane />
      ) : (
        <BuilderDnd>
          <Box sx={{ flex: 1, display: 'flex', minHeight: 0 }}>
            {wide || medium ? (
              <Panel side="left" width={wide ? 272 : 240}>
                <Palette />
              </Panel>
            ) : (
              <Drawer open={drawer === 'palette'} onClose={() => setDrawer(null)} slotProps={{ paper: { sx: { width: 280 } } }}>
                <Palette />
              </Drawer>
            )}
            <Canvas />
            {wide ? (
              <Panel side="right" width={340}>
                <Inspector />
              </Panel>
            ) : (
              <Drawer
                anchor="right"
                open={drawer === 'inspector'}
                onClose={() => setDrawer(null)}
                slotProps={{ paper: { sx: { width: 340, maxWidth: '92vw' } } }}
              >
                <Inspector />
              </Drawer>
            )}
          </Box>
        </BuilderDnd>
      )}
    </Box>
  );
}

export default function BuilderPage() {
  const { id } = useParams();
  const loaded = useBuilder((s) => s.form?.id === id);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setError(undefined);
    api.getForm(id).then(
      (form) => !cancelled && useBuilder.getState().load(form),
      (e: Error) => !cancelled && setError(e.message),
    );
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error)
    return (
      <Box sx={{ maxWidth: 480, mx: 'auto', mt: 12, px: 2 }}>
        <Alert
          severity="error"
          action={
            <Button component={RouterLink} to="/" color="inherit">
              Back
            </Button>
          }
        >
          {error}
        </Alert>
      </Box>
    );
  if (!loaded)
    return (
      <Box sx={{ height: '100dvh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress />
      </Box>
    );
  return <Workspace />;
}
