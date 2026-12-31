import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import Add from '@mui/icons-material/Add';
import ChevronLeft from '@mui/icons-material/ChevronLeft';
import ChevronRight from '@mui/icons-material/ChevronRight';
import ContentCopy from '@mui/icons-material/ContentCopy';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import MoreVert from '@mui/icons-material/MoreVert';
import ViewAgenda from '@mui/icons-material/ViewAgenda';
import {
  Box,
  Button,
  ButtonBase,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Stack,
  ThemeProvider,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import { memo, useMemo, useState } from 'react';
import type { FormPage, FormTheme } from '@formsmith/shared';
import { createFormTheme } from '../../../theme/theme';
import { dndId } from './dnd';
import { SectionCard } from './SectionCard';
import { selectIsSelected, useBuilder } from '../store';

function PageTabs({ pages, activePageId }: { pages: FormPage[]; activePageId: string }) {
  const { select, addPage, movePage, duplicatePage, removePage } = useBuilder.getState();
  const [menu, setMenu] = useState<{ el: HTMLElement; page: FormPage; index: number } | null>(null);

  return (
    <Stack
      direction="row"
      onClick={(e) => e.stopPropagation()}
      sx={{ alignItems: 'center', gap: 1, mb: 2.5, overflowX: 'auto', pb: 0.5, scrollbarWidth: 'thin' }}
    >
      {pages.map((p, i) => {
        const active = p.id === activePageId;
        return (
          <Box key={p.id} sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
            {i > 0 && <Box sx={{ width: 18, height: 2, bgcolor: 'divider', mr: 1, borderRadius: '8px' }} />}
            <ButtonBase
              onClick={() => select({ kind: 'page', id: p.id })}
              sx={(t) => ({
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                pl: 0.75,
                pr: 0.5,
                py: 0.5,
                borderRadius: '999px',
                border: `1px solid ${active ? t.palette.primary.main : t.palette.divider}`,
                bgcolor: active ? alpha(t.palette.primary.main, 0.12) : alpha(t.palette.background.paper, 0.6),
                boxShadow: active ? `0 6px 20px -10px ${t.palette.primary.main}` : 'none',
                transition: 'all .15s',
              })}
            >
              <Box
                sx={(t) => ({
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  fontSize: 12,
                  fontWeight: 800,
                  color: active ? '#fff' : 'text.secondary',
                  bgcolor: active ? 'primary.main' : alpha(t.palette.text.primary, 0.08),
                })}
              >
                {i + 1}
              </Box>
              <Typography variant="body2" sx={{ fontWeight: 650, maxWidth: 160 }} noWrap>
                {p.title || `Step ${i + 1}`}
              </Typography>
              <IconButton
                size="small"
                component="span"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenu({ el: e.currentTarget, page: p, index: i });
                }}
                sx={{ p: 0.25 }}
                aria-label="Step actions"
              >
                <MoreVert sx={{ fontSize: 16 }} />
              </IconButton>
            </ButtonBase>
          </Box>
        );
      })}
      <Tooltip title="Add step">
        <IconButton onClick={addPage} size="small" sx={{ border: 1, borderColor: 'divider', borderStyle: 'dashed', flexShrink: 0 }}>
          <Add fontSize="small" />
        </IconButton>
      </Tooltip>
      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)}>
        <MenuItem disabled={!menu || menu.index === 0} onClick={() => (movePage(menu!.page.id, -1), setMenu(null))}>
          <ListItemIcon>
            <ChevronLeft fontSize="small" />
          </ListItemIcon>
          <ListItemText>Move earlier</ListItemText>
        </MenuItem>
        <MenuItem disabled={!menu || menu.index === pages.length - 1} onClick={() => (movePage(menu!.page.id, 1), setMenu(null))}>
          <ListItemIcon>
            <ChevronRight fontSize="small" />
          </ListItemIcon>
          <ListItemText>Move later</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => (duplicatePage(menu!.page.id), setMenu(null))}>
          <ListItemIcon>
            <ContentCopy fontSize="small" />
          </ListItemIcon>
          <ListItemText>Duplicate step</ListItemText>
        </MenuItem>
        <MenuItem disabled={pages.length <= 1} onClick={() => (removePage(menu!.page.id), setMenu(null))} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <DeleteOutline fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Delete step</ListItemText>
        </MenuItem>
      </Menu>
    </Stack>
  );
}

const PageCanvas = memo(function PageCanvas({
  page,
  variant,
  label,
}: {
  page: FormPage;
  variant: FormTheme['inputVariant'];
  label?: string;
}) {
  const addSection = useBuilder((s) => s.addSection);
  const select = useBuilder((s) => s.select);
  const pageSelected = useBuilder(selectIsSelected(page.id));
  const sectionIds = useMemo(() => page.sections.map((s) => dndId.section(s.id)), [page.sections]);

  return (
    <Box sx={{ animation: 'fs-fade-up .2s ease both' }}>
      {label !== undefined && (
        <ButtonBase
          onClick={(e) => (e.stopPropagation(), select({ kind: 'page', id: page.id }))}
          sx={{
            display: 'block',
            textAlign: 'left',
            mb: 1.5,
            px: 1,
            py: 0.5,
            borderRadius: '8px',
            outline: pageSelected ? 2 : 0,
            outlineColor: 'primary.main',
            outlineStyle: 'solid',
          }}
        >
          <Typography variant="overline" color="primary">
            {label}
          </Typography>
          {page.description && (
            <Typography variant="body2" color="text.secondary">
              {page.description}
            </Typography>
          )}
        </ButtonBase>
      )}
      <SortableContext items={sectionIds} strategy={verticalListSortingStrategy}>
        <Stack sx={{ gap: 2.5 }}>
          {page.sections.map((s, i) => (
            <SectionCard key={s.id} section={s} pageId={page.id} index={i} count={page.sections.length} variant={variant} />
          ))}
        </Stack>
      </SortableContext>
      <Button
        fullWidth
        startIcon={<ViewAgenda fontSize="small" />}
        onClick={(e) => (e.stopPropagation(), addSection(page.id))}
        sx={(t) => ({
          mt: 2.5,
          py: 1.5,
          border: `1.5px dashed ${t.palette.divider}`,
          color: 'text.secondary',
          borderRadius: `${Number(t.shape.borderRadius) + 4}px`,
          '&:hover': { borderColor: 'primary.main', color: 'primary.main', bgcolor: alpha(t.palette.primary.main, 0.04) },
        })}
      >
        Add section
      </Button>
    </Box>
  );
});

export function Canvas() {
  const form = useBuilder((s) => s.form)!;
  const activePageId = useBuilder((s) => s.activePageId);
  const select = useBuilder((s) => s.select);
  const formSelected = useBuilder((s) => s.selection.kind === 'form');
  const multistep = form.settings.layout === 'multistep';
  const activePage = form.pages.find((p) => p.id === activePageId) ?? form.pages[0];
  const variant = form.settings.theme.inputVariant;
  const outer = useTheme();
  const formTheme = useMemo(() => createFormTheme(outer.palette.mode, form.settings.theme), [outer.palette.mode, form.settings.theme]);

  return (
    <ThemeProvider theme={formTheme}>
      <Box
        onClick={() => select({ kind: 'form' })}
        sx={(t) => ({
          flex: 1,
          overflow: 'auto',
          position: 'relative',
          backgroundImage: `radial-gradient(${alpha(t.palette.text.primary, t.palette.mode === 'dark' ? 0.07 : 0.09)} 1px, transparent 1px)`,
          backgroundSize: '22px 22px',
        })}
      >
        <Box sx={{ maxWidth: 880, mx: 'auto', px: { xs: 2, md: 4 }, py: 4, pb: 16 }}>
          {/* form header */}
          <ButtonBase
            onClick={(e) => (e.stopPropagation(), select({ kind: 'form' }))}
            sx={(t) => ({
              display: 'block',
              width: '100%',
              textAlign: 'left',
              mb: 3,
              p: 2.5,
              borderRadius: `${Number(t.shape.borderRadius) + 6}px`,
              position: 'relative',
              overflow: 'hidden',
              border: `1px solid ${formSelected ? t.palette.primary.main : 'transparent'}`,
              transition: 'border-color .15s, background-color .15s',
              '&:hover': { bgcolor: alpha(t.palette.text.primary, 0.03) },
              '&::before': {
                content: '""',
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: 4,
                backgroundImage: `linear-gradient(${form.settings.theme.primaryColor}, ${alpha(form.settings.theme.primaryColor, 0.2)})`,
              },
            })}
          >
            <Typography variant="h4" sx={{ fontSize: 28 }}>
              {form.title || 'Untitled form'}
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5 }}>
              {form.description || 'Click to add a description, layout and theme.'}
            </Typography>
          </ButtonBase>

          {multistep ? (
            <>
              <PageTabs pages={form.pages} activePageId={activePage.id} />
              <PageCanvas key={activePage.id} page={activePage} variant={variant} />
            </>
          ) : (
            <Stack sx={{ gap: 5 }}>
              {form.pages.map((p, i) => (
                <PageCanvas key={p.id} page={p} variant={variant} label={form.pages.length > 1 ? p.title || `Part ${i + 1}` : undefined} />
              ))}
            </Stack>
          )}
        </Box>
      </Box>
    </ThemeProvider>
  );
}
