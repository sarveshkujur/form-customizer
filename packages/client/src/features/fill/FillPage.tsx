import { Alert, Box, Container, Skeleton, Stack, Typography, useTheme } from '@mui/material';
import { useEffect } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import { api, ApiError } from '../../api/client';
import { useAsync } from '../../api/useAsync';
import { LogoMark } from '../../components/Brand';
import { formBackground } from '../renderer/background';
import { FormCard, FormRenderer } from '../renderer/FormRenderer';

export default function FillPage() {
  const { id = '' } = useParams();
  const theme = useTheme();
  const { data: form, error, loading } = useAsync(() => api.getForm(id), [id]);

  useEffect(() => {
    if (form) document.title = `${form.title} · Formsmith`;
    return () => {
      document.title = 'Formsmith';
    };
  }, [form]);

  const bg = form ? formBackground(theme.palette.mode, form.settings.theme) : undefined;

  return (
    <Box sx={{ minHeight: '100dvh', background: bg, backgroundAttachment: 'fixed', transition: 'background .3s' }}>
      <Container maxWidth="md" sx={{ py: { xs: 3, sm: 7 }, px: { xs: 1.5, sm: 3 } }}>
        {loading && (
          <FormCard>
            <Skeleton width="60%" height={48} />
            <Skeleton width="85%" sx={{ mb: 4 }} />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} variant="rounded" height={56} sx={{ mb: 2.5 }} />
            ))}
          </FormCard>
        )}
        {error && (
          <FormCard>
            <Typography variant="h5" sx={{ mb: 1 }}>
              {error instanceof ApiError && error.status === 404 ? 'Form not found' : 'Something went wrong'}
            </Typography>
            <Typography color="text.secondary">
              {error instanceof ApiError && error.status === 404 ? 'This link may be wrong, or the form was deleted.' : error.message}
            </Typography>
          </FormCard>
        )}
        {form && (
          <Box sx={{ animation: 'fs-fade-up .35s ease both' }}>
            {form.status !== 'published' && (
              <Alert severity="warning" sx={{ mb: 2, borderRadius: '12px' }}>
                This form is a draft. You can try it out, but it won’t accept responses until it’s published.
              </Alert>
            )}
            <FormCard>
              <FormRenderer
                form={form}
                onSubmit={async (values) => {
                  try {
                    await api.submit(form.id, values);
                  } catch (e) {
                    if (e instanceof ApiError && e.status === 422 && e.details && typeof e.details === 'object') {
                      return { fieldErrors: e.details as Record<string, string> };
                    }
                    return { error: (e as Error).message };
                  }
                }}
              />
            </FormCard>
          </Box>
        )}
        <Stack
          direction="row"
          component={RouterLink}
          to="/"
          sx={{
            justifyContent: 'center',
            alignItems: 'center',
            gap: 1,
            mt: 4,
            color: 'text.secondary',
            textDecoration: 'none',
            opacity: 0.8,
            '&:hover': { opacity: 1 },
          }}
        >
          <LogoMark size={18} />
          <Typography variant="caption" sx={{ fontWeight: 600 }}>
            Made with Formsmith
          </Typography>
        </Stack>
      </Container>
    </Box>
  );
}
