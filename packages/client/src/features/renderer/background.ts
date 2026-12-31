import { alpha, type PaletteMode } from '@mui/material/styles';
import type { FormTheme } from '@formsmith/shared';
import { BRAND, meshBackground } from '../../theme/theme';

export function formBackground(mode: PaletteMode, theme: FormTheme): string {
  const base = mode === 'dark' ? '#0A0B14' : '#F5F6FB';
  if (theme.background === 'plain') return base;
  if (theme.background === 'gradient') {
    const a = mode === 'dark' ? 0.35 : 0.22;
    return `linear-gradient(160deg, ${alpha(theme.primaryColor, a)} 0%, ${alpha(BRAND.secondary, a * 0.4)} 55%, transparent 100%), ${base}`;
  }
  return `${meshBackground(mode, theme.primaryColor)}, ${base}`;
}
