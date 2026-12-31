import { alpha, createTheme, darken, lighten, type PaletteMode, type Theme } from '@mui/material/styles';
import type { FormTheme } from '@formsmith/shared';

export const BRAND = {
  primary: '#6750F8',
  secondary: '#FF5C8A',
  accent: '#22D3EE',
  gradient: 'linear-gradient(135deg, #7C6CFF 0%, #B55CFF 45%, #FF5C8A 100%)',
};

const FONT = '"Inter Variable", "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function createAppTheme(mode: PaletteMode, primary = BRAND.primary, radius = 12): Theme {
  const dark = mode === 'dark';
  const bg = dark ? '#0A0B14' : '#F5F6FB';
  const paper = dark ? '#121423' : '#FFFFFF';
  const border = dark ? alpha('#FFFFFF', 0.08) : alpha('#0F1222', 0.08);

  return createTheme({
    palette: {
      mode,
      primary: { main: primary, light: lighten(primary, 0.2), dark: darken(primary, 0.15), contrastText: '#fff' },
      secondary: { main: BRAND.secondary },
      info: { main: BRAND.accent },
      background: { default: bg, paper },
      divider: border,
      text: dark ? { primary: '#ECEDF7', secondary: alpha('#ECEDF7', 0.62) } : { primary: '#151829', secondary: alpha('#151829', 0.6) },
    },
    shape: { borderRadius: radius },
    typography: {
      fontFamily: FONT,
      h1: { fontWeight: 800, letterSpacing: '-0.035em' },
      h2: { fontWeight: 800, letterSpacing: '-0.03em' },
      h3: { fontWeight: 750, letterSpacing: '-0.025em' },
      h4: { fontWeight: 700, letterSpacing: '-0.02em' },
      h5: { fontWeight: 700, letterSpacing: '-0.015em' },
      h6: { fontWeight: 650, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600, letterSpacing: '-0.005em' },
      button: { fontWeight: 600, textTransform: 'none', letterSpacing: 0 },
      overline: { fontWeight: 700, letterSpacing: '0.08em' },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { WebkitFontSmoothing: 'antialiased', MozOsxFontSmoothing: 'grayscale' },
          '::selection': { background: alpha(primary, 0.3) },
          '*::-webkit-scrollbar': { width: 10, height: 10 },
          '*::-webkit-scrollbar-thumb': {
            background: alpha(dark ? '#fff' : '#000', 0.14),
            borderRadius: 10,
            border: '3px solid transparent',
            backgroundClip: 'content-box',
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { backgroundImage: 'none' } },
      },
      MuiCard: {
        styleOverrides: { root: { border: `1px solid ${border}` } },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            borderRadius: Math.max(8, radius - 2),
            paddingInline: 16,
            variants: [
              {
                props: { variant: 'contained', color: 'primary' },
                style: {
                  backgroundImage: `linear-gradient(135deg, ${lighten(primary, 0.12)}, ${darken(primary, 0.08)})`,
                  boxShadow: `0 6px 20px -6px ${alpha(primary, 0.6)}, inset 0 1px 0 ${alpha('#fff', 0.2)}`,
                  '&:hover': { boxShadow: `0 10px 28px -8px ${alpha(primary, 0.7)}, inset 0 1px 0 ${alpha('#fff', 0.25)}` },
                  '&.Mui-disabled': { backgroundImage: 'none', boxShadow: 'none' },
                },
              },
            ],
          },
        },
      },
      MuiIconButton: { styleOverrides: { root: { borderRadius: 10 } } },
      MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600 } } },
      MuiTooltip: {
        defaultProps: { arrow: true, enterDelay: 400 },
        styleOverrides: {
          tooltip: { fontSize: 12, fontWeight: 500, background: dark ? '#2A2D45' : '#1B1E33', borderRadius: 8, padding: '6px 10px' },
          arrow: { color: dark ? '#2A2D45' : '#1B1E33' },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: dark ? alpha('#fff', 0.02) : alpha('#fff', 0.8),
            transition: 'box-shadow .15s ease, border-color .15s ease',
            '&.Mui-focused': { boxShadow: `0 0 0 4px ${alpha(primary, 0.16)}` },
          },
          notchedOutline: { borderColor: dark ? alpha('#fff', 0.14) : alpha('#0F1222', 0.16) },
        },
      },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', fontWeight: 600, minHeight: 44 } } },
      MuiMenu: {
        styleOverrides: {
          paper: { border: `1px solid ${border}`, boxShadow: '0 18px 50px -12px rgba(0,0,0,.35)' },
        },
      },
      MuiDialog: {
        styleOverrides: { paper: { border: `1px solid ${border}`, borderRadius: radius + 6 } },
      },
    },
  });
}

/** Theme used to render a published form, honouring its own colour, radius and mode. */
export function createFormTheme(mode: PaletteMode, formTheme: FormTheme): Theme {
  return createAppTheme(mode, formTheme.primaryColor, formTheme.radius);
}

export function meshBackground(mode: PaletteMode, primary = BRAND.primary) {
  const a = mode === 'dark' ? 0.28 : 0.16;
  return [
    `radial-gradient(60rem 40rem at 10% -10%, ${alpha(primary, a)}, transparent 60%)`,
    `radial-gradient(50rem 36rem at 100% 0%, ${alpha(BRAND.secondary, a * 0.7)}, transparent 60%)`,
    `radial-gradient(40rem 30rem at 50% 110%, ${alpha(BRAND.accent, a * 0.5)}, transparent 60%)`,
  ].join(',');
}
