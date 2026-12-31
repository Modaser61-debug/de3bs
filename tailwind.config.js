/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        obsidian: {
          950: '#040404',
          900: '#070707',
          850: '#0c0c0d',
          800: '#111113',
          700: '#1a1a1d',
          600: '#27272b',
        },
        gold: {
          300: '#f5dc82',
          400: '#e9c85d',
          500: '#d4af37',
          600: '#b38f22',
          pill: '#f7d825',
        },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Cinzel"', '"Cairo"', 'serif'],
        sans: ['"Cairo"', '"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"Space Mono"', '"Cairo"', 'monospace'],
      },
      animation: {
        marquee: 'marquee 28s linear infinite',
        'marquee-fast': 'marquee 18s linear infinite',
        fadeIn: 'fadeIn 0.35s ease-out',
        slideUp: 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        slideInStart: 'slideInStart 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
        slideInEnd: 'slideInEnd 0.35s cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        marquee: {
          '0%': { transform: 'translateX(0%)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInStart: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        slideInEnd: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
};
