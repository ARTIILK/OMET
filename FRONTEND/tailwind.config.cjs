/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: 'var(--color-primary)',
        'bg-primary': 'var(--color-bg-primary)',
        'bg-secondary': 'var(--color-bg-secondary)',
        'text-primary': 'var(--color-text-primary)',
        subtle: 'var(--color-text-secondary)',
      },
      spacing: {
        28: '7rem',
      },
      borderRadius: {
        xl: 'var(--radius-xl)',
      },
    },
  },
  plugins: [],
};
