export type AppTheme = 'modern-light' | 'dark-pro' | 'corporate-neutral';

export type ThemeTokenMap = Record<string, string>;

export const THEME_TOKENS: Record<AppTheme, ThemeTokenMap> = {
  'modern-light': {
    '--color-bg-primary': '#fdf2f2',
    '--color-bg-secondary': '#fff7ed',
    '--color-bg-tertiary': '#ffedd5',
    '--color-bg-card': 'rgba(255, 255, 255, 0.8)',
    '--color-primary': '#f97316',
    '--color-primary-dark': '#ea580c',
    '--color-primary-light': '#fb923c',
    '--color-text-primary': '#431407',
    '--color-text-secondary': '#9a3412',
    '--color-text-tertiary': '#c2410c',
    '--gradient-primary': 'linear-gradient(135deg, #f97316 0%, #fbbf24 100%)',
    '--shadow-glow': '0 0 20px rgba(249, 115, 22, 0.4)',
  },
  'dark-pro': {
    '--color-bg-primary': '#00020a',
    '--color-bg-secondary': '#010414',
    '--color-bg-tertiary': '#0a0f2c',
    '--color-bg-card': 'rgba(10, 15, 44, 0.8)',
    '--color-primary': '#38bdf8',
    '--color-primary-dark': '#0ea5e9',
    '--color-primary-light': '#7dd3fc',
    '--color-text-primary': '#f8fafc',
    '--color-text-secondary': '#94a3b8',
    '--color-text-tertiary': '#38bdf8',
    '--gradient-primary': 'linear-gradient(135deg, #0ea5e9 0%, #312e81 100%)',
    '--shadow-glow': '0 0 25px rgba(56, 189, 248, 0.4)',
  },
  'corporate-neutral': {
    '--color-bg-primary': '#020617',
    '--color-bg-secondary': '#0f172a',
    '--color-bg-tertiary': '#1e293b',
    '--color-bg-card': 'rgba(15, 23, 42, 0.7)',
    '--color-primary': '#f43f5e',
    '--color-primary-dark': '#e11d48',
    '--color-primary-light': '#fb7185',
    '--color-text-primary': '#f8fafc',
    '--color-text-secondary': '#cbd5e1',
    '--color-text-tertiary': '#94a3b8',
    '--gradient-primary': 'linear-gradient(135deg, #f43f5e 0%, #8b5cf6 100%)',
    '--shadow-glow': '0 0 20px rgba(244, 63, 94, 0.4)',
  },
};
