import React from 'react';
import { THEME_TOKENS, type AppTheme } from './tokens';

const THEME_KEY = 'app-theme-v1';
const resolveInitialTheme = (): AppTheme => {
  const stored = localStorage.getItem(THEME_KEY) as AppTheme | null;
  return stored ?? 'modern-light';
};

export const ThemeContext = React.createContext<{
  getTheme: () => AppTheme;
  setTheme: (t: AppTheme) => void;
}>({ getTheme: () => 'modern-light', setTheme: () => {} });

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const themeRef = React.useRef<AppTheme>(resolveInitialTheme());

  const applyThemeToRoot = React.useCallback((theme: AppTheme) => {
    const root = document.documentElement;
    const tokens = THEME_TOKENS[theme];
    Object.entries(tokens).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
    root.setAttribute('data-theme', theme);
  }, []);

  const setTheme = React.useCallback(
    (theme: AppTheme) => {
      if (themeRef.current === theme) return;
      themeRef.current = theme;
      localStorage.setItem(THEME_KEY, theme);
      applyThemeToRoot(theme);
    },
    [applyThemeToRoot],
  );

  React.useLayoutEffect(() => {
    applyThemeToRoot(themeRef.current);
  }, [applyThemeToRoot]);

  const contextValue = React.useMemo(
    () => ({
      getTheme: () => themeRef.current,
      setTheme,
    }),
    [setTheme],
  );

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
};
