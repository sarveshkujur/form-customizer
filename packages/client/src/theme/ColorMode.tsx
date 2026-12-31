import { CssBaseline, GlobalStyles, ThemeProvider, type PaletteMode } from '@mui/material';
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';
import { createAppTheme, meshBackground } from './theme';

interface ColorModeContextValue {
  mode: PaletteMode;
  toggle: () => void;
}

const ColorModeContext = createContext<ColorModeContextValue>({ mode: 'dark', toggle: () => {} });
const STORAGE_KEY = 'formsmith:color-mode';

function initialMode(): PaletteMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    /* storage unavailable */
  }
  return window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function ColorModeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<PaletteMode>(initialMode);
  const toggle = useCallback(() => {
    setMode((m) => {
      const next = m === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const theme = useMemo(() => createAppTheme(mode), [mode]);
  const value = useMemo(() => ({ mode, toggle }), [mode, toggle]);

  return (
    <ColorModeContext value={value}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        <GlobalStyles
          styles={{
            body: {
              backgroundImage: meshBackground(mode),
              backgroundAttachment: 'fixed',
              minHeight: '100vh',
            },
            '@keyframes fs-fade-up': {
              from: { opacity: 0, transform: 'translateY(8px)' },
              to: { opacity: 1, transform: 'none' },
            },
            '@keyframes fs-pop': {
              '0%': { transform: 'scale(.6)', opacity: 0 },
              '60%': { transform: 'scale(1.08)', opacity: 1 },
              '100%': { transform: 'scale(1)' },
            },
            '@keyframes fs-shimmer': {
              from: { backgroundPosition: '-200% 0' },
              to: { backgroundPosition: '200% 0' },
            },
          }}
        />
        {children}
      </ThemeProvider>
    </ColorModeContext>
  );
}

export const useColorMode = () => use(ColorModeContext);
