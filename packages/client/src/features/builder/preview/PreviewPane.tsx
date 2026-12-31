import Computer from '@mui/icons-material/Computer';
import PhoneIphone from '@mui/icons-material/PhoneIphone';
import TabletMac from '@mui/icons-material/TabletMac';
import { Alert, Box, Stack, ToggleButton, ToggleButtonGroup, Typography, useTheme } from '@mui/material';
import { useState } from 'react';
import { FormCard, FormRenderer } from '../../renderer/FormRenderer';
import { formBackground } from '../../renderer/background';
import { useBuilder, type Device } from '../store';

const WIDTHS: Record<Device, number> = { desktop: 860, tablet: 680, mobile: 390 };

export function PreviewPane() {
  const form = useBuilder((s) => s.form)!;
  const revision = useBuilder((s) => s.revision);
  const device = useBuilder((s) => s.device);
  const setDevice = useBuilder((s) => s.setDevice);
  const theme = useTheme();
  const [lastSubmission, setLastSubmission] = useState<string>();

  return (
    <Box
      sx={{ flex: 1, overflow: 'auto', background: formBackground(theme.palette.mode, form.settings.theme), transition: 'background .3s' }}
    >
      <Stack direction="row" sx={{ justifyContent: 'center', pt: 2.5 }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={device}
          onChange={(_, v) => v && setDevice(v)}
          sx={(t) => ({ bgcolor: t.palette.background.paper, borderRadius: '10px', boxShadow: '0 10px 30px -12px rgba(0,0,0,.4)' })}
        >
          <ToggleButton value="desktop" aria-label="Desktop">
            <Computer fontSize="small" sx={{ mr: 0.75 }} /> Desktop
          </ToggleButton>
          <ToggleButton value="tablet" aria-label="Tablet">
            <TabletMac fontSize="small" sx={{ mr: 0.75 }} /> Tablet
          </ToggleButton>
          <ToggleButton value="mobile" aria-label="Mobile">
            <PhoneIphone fontSize="small" sx={{ mr: 0.75 }} /> Mobile
          </ToggleButton>
        </ToggleButtonGroup>
      </Stack>
      <Box
        sx={{
          width: '100%',
          maxWidth: WIDTHS[device],
          mx: 'auto',
          px: 2,
          py: 4,
          pb: 10,
          transition: 'max-width .35s cubic-bezier(.2,.8,.2,1)',
        }}
      >
        <FormCard compact={device === 'mobile'}>
          <FormRenderer
            key={revision}
            form={form}
            onSubmit={async (values) => {
              await new Promise((r) => setTimeout(r, 500));
              setLastSubmission(JSON.stringify(values, null, 2));
            }}
            footerNote={
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center' }}>
                Preview mode — responses are not saved.
              </Typography>
            }
          />
        </FormCard>
        {lastSubmission && (
          <Alert
            severity="info"
            sx={{ mt: 3, '& pre': { m: 0, fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-word' } }}
            onClose={() => setLastSubmission(undefined)}
          >
            <Typography variant="subtitle2" sx={{ mb: 1 }}>
              Data that would be submitted
            </Typography>
            <pre>{lastSubmission}</pre>
          </Alert>
        )}
      </Box>
    </Box>
  );
}
