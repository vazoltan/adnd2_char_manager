/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        parchment: {
          50: '#fdf8f0',
          100: '#f5e6d0',
          200: '#edd5b0',
          300: '#dfc490',
          400: '#d4b370',
          500: '#c9a250',
          600: '#b89240',
          700: '#a78230',
          800: '#967220',
          900: '#856210',
        },
        adnd: {
          red: '#8B0000',
          gold: '#DAA520',
          dark: '#1a1a1a',
          darker: '#0d0d0d',
        },
      },
      fontFamily: {
        fantasy: ['Cinzel', 'serif'],
        body: ['Crimson Text', 'serif'],
      },
    },
  },
  plugins: [],
}
