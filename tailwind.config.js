/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        raakky: {
          red: '#d90429',
          'red-dark': '#9b031c',
          'red-light': '#ff4d6d',
          orange: '#f97316',
          'orange-dark': '#c2410c',
          yellow: '#facc15',
          cream: '#fffdfa',
          'cream-warm': '#faf6f0',
          charcoal: '#050505',
          'charcoal-card': '#121212',
          'charcoal-border': '#262626',
          'charcoal-muted': '#737373',
          green: '#16a34a',
          'green-light': '#22c55e',
          'green-bg': '#f0fdf4',
          'red-bg': '#fef2f2',
          'yellow-bg': '#fefce8',
          'blue-bg': '#eff6ff',
        }
      },
      fontFamily: {
        heading: ['"Barlow Condensed"', 'sans-serif'],
        sans: ['"DM Sans"', '"Noto Sans Tamil"', 'sans-serif'],
        tamil: ['"Noto Sans Tamil"', 'sans-serif'],
      },
      boxShadow: {
        'sm-subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'card': '0 2px 4px -1px rgba(0, 0, 0, 0.06), 0 1px 2px -1px rgba(0, 0, 0, 0.04)',
      }
    },
  },
  plugins: [],
}
