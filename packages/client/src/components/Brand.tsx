import DarkMode from '@mui/icons-material/DarkMode';
import LightMode from '@mui/icons-material/LightMode';
import { Box, IconButton, Tooltip, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { useColorMode } from '../theme/ColorMode';
import { BRAND } from '../theme/theme';

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <Box
      component="svg"
      viewBox="0 0 64 64"
      sx={{ width: size, height: size, flexShrink: 0, filter: 'drop-shadow(0 6px 14px rgba(124,108,255,.45))' }}
      aria-hidden
    >
      <defs>
        <linearGradient id="fs-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7C6CFF" />
          <stop offset="1" stopColor="#FF5C8A" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#fs-logo)" />
      <rect x="16" y="16" width="32" height="7" rx="3.5" fill="#fff" />
      <rect x="16" y="28.5" width="22" height="7" rx="3.5" fill="#fff" opacity=".85" />
      <rect x="16" y="41" width="14" height="7" rx="3.5" fill="#fff" opacity=".7" />
    </Box>
  );
}

export function Logo() {
  return (
    <Box
      component={RouterLink}
      to="/"
      sx={{ display: 'flex', alignItems: 'center', gap: 1.25, textDecoration: 'none', color: 'text.primary' }}
    >
      <LogoMark />
      <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: '-0.03em' }}>
        Formsmith
      </Typography>
    </Box>
  );
}

export function ColorModeToggle() {
  const { mode, toggle } = useColorMode();
  return (
    <Tooltip title={mode === 'dark' ? 'Light mode' : 'Dark mode'}>
      <IconButton onClick={toggle} aria-label="Toggle colour mode">
        {mode === 'dark' ? <LightMode fontSize="small" /> : <DarkMode fontSize="small" />}
      </IconButton>
    </Tooltip>
  );
}

export const gradientText = {
  backgroundImage: BRAND.gradient,
  backgroundClip: 'text',
  WebkitBackgroundClip: 'text',
  color: 'transparent',
} as const;
