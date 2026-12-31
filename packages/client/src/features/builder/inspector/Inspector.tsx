import ContentCopy from '@mui/icons-material/ContentCopy';
import DeleteOutline from '@mui/icons-material/DeleteOutlined';
import Settings from '@mui/icons-material/Settings';
import ViewAgenda from '@mui/icons-material/ViewAgenda';
import ViewCarousel from '@mui/icons-material/ViewCarousel';
import { Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import type { ReactNode } from 'react';
import { FIELD_REGISTRY } from '../../../lib/fieldRegistry';
import { locateField, locateSection, useBuilder } from '../store';
import { FieldInspector } from './FieldInspector';
import { FormInspector, PageInspector, SectionInspector } from './OtherInspectors';

function Header({
  icon,
  color,
  title,
  subtitle,
  actions,
}: {
  icon: ReactNode;
  color: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, px: 2, py: 1.75, borderBottom: 1, borderColor: 'divider' }}>
      <Box
        sx={{
          width: 34,
          height: 34,
          borderRadius: '8px',
          display: 'grid',
          placeItems: 'center',
          bgcolor: alpha(color, 0.15),
          color,
          flexShrink: 0,
        }}
      >
        {icon}
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="subtitle2" noWrap>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary" noWrap component="div">
          {subtitle}
        </Typography>
      </Box>
      {actions}
    </Stack>
  );
}

export function Inspector() {
  const form = useBuilder((s) => s.form)!;
  const selection = useBuilder((s) => s.selection);
  const { duplicateField, removeField, duplicateSection, removeSection, duplicatePage, removePage } = useBuilder.getState();

  let content: ReactNode;
  if (selection.kind === 'field') {
    const loc = locateField(form, selection.id);
    if (loc) {
      const meta = FIELD_REGISTRY[loc.field.type];
      content = (
        <>
          <Header
            icon={<meta.icon fontSize="small" />}
            color={meta.color}
            title={loc.field.label || meta.label}
            subtitle={`${meta.label} · in ${loc.section.title || 'section'}`}
            actions={
              <>
                <Tooltip title="Duplicate">
                  <IconButton size="small" onClick={() => duplicateField(loc.field.id)}>
                    <ContentCopy fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" onClick={() => removeField(loc.field.id)} sx={{ '&:hover': { color: 'error.main' } }}>
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            }
          />
          <FieldInspector key={loc.field.id} field={loc.field} />
        </>
      );
    }
  } else if (selection.kind === 'section') {
    const loc = locateSection(form, selection.id);
    if (loc)
      content = (
        <>
          <Header
            icon={<ViewAgenda fontSize="small" />}
            color="#38BDF8"
            title={loc.section.title || 'Untitled section'}
            subtitle={`Section · ${loc.section.fields.length} element${loc.section.fields.length === 1 ? '' : 's'}`}
            actions={
              <>
                <Tooltip title="Duplicate section">
                  <IconButton size="small" onClick={() => duplicateSection(loc.section.id)}>
                    <ContentCopy fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete section">
                  <IconButton size="small" onClick={() => removeSection(loc.section.id)} sx={{ '&:hover': { color: 'error.main' } }}>
                    <DeleteOutline fontSize="small" />
                  </IconButton>
                </Tooltip>
              </>
            }
          />
          <SectionInspector key={loc.section.id} section={loc.section} />
        </>
      );
  } else if (selection.kind === 'page') {
    const page = form.pages.find((p) => p.id === selection.id);
    if (page)
      content = (
        <>
          <Header
            icon={<ViewCarousel fontSize="small" />}
            color="#A78BFA"
            title={page.title || 'Untitled step'}
            subtitle={`Step · ${page.sections.length} section${page.sections.length === 1 ? '' : 's'}`}
            actions={
              <>
                <Tooltip title="Duplicate step">
                  <IconButton size="small" onClick={() => duplicatePage(page.id)}>
                    <ContentCopy fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title={form.pages.length <= 1 ? 'A form needs at least one step' : 'Delete step'}>
                  <span>
                    <IconButton
                      size="small"
                      disabled={form.pages.length <= 1}
                      onClick={() => removePage(page.id)}
                      sx={{ '&:hover': { color: 'error.main' } }}
                    >
                      <DeleteOutline fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              </>
            }
          />
          <PageInspector key={page.id} page={page} />
        </>
      );
  }

  if (!content)
    content = (
      <>
        <Header
          icon={<Settings fontSize="small" />}
          color={form.settings.theme.primaryColor}
          title="Form settings"
          subtitle="Layout, theme and submission"
        />
        <FormInspector form={form} />
      </>
    );

  return <Box sx={{ height: '100%', overflow: 'auto' }}>{content}</Box>;
}
