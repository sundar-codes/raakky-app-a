/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['selector', '[data-theme="dark"]'],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        raakky: {
          red: '#d90429',
          'red-dark': '#b80222',
          'red-deep': '#8f021a',
          'red-soft': 'rgba(217, 4, 41, 0.1)',
          flame: '#ea580c',
          amber: '#d97706',
          gold: '#f59e0b',
          cream: '#faf8f5',
          stone: '#f2efe9',
          charcoal: '#141416',
          obsidian: '#0b0b0d',
          green: '#15803d',
        },
        surface: {
          bg: 'var(--rk-bg)',
          card: 'var(--rk-surface)',
          subtle: 'var(--rk-surface-subtle)',
          elevated: 'var(--rk-surface-elevated)',
          header: 'var(--rk-header)',
        },
        ink: {
          primary: 'var(--rk-text)',
          secondary: 'var(--rk-text-secondary)',
          muted: 'var(--rk-text-muted)',
        },
        line: {
          DEFAULT: 'var(--rk-border)',
          strong: 'var(--rk-border-strong)',
        },
      },
      fontFamily: {
        heading: ['"Barlow Condensed"', '"Noto Sans Tamil"', 'sans-serif'],
        sans: ['"DM Sans"', '"Noto Sans Tamil"', 'sans-serif'],
        tamil: ['"Noto Sans Tamil"', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 1px 2px rgba(20, 20, 22, 0.04), 0 4px 12px rgba(20, 20, 22, 0.03)',
        'elevated': '0 10px 30px -6px rgba(20, 20, 22, 0.12), 0 2px 6px rgba(20, 20, 22, 0.04)',
        'nav-bottom': '0 -4px 20px rgba(0, 0, 0, 0.06)',
      }
    },
  },
  plugins: [],
};
