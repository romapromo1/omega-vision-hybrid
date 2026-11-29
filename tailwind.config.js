/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Onest', 'Inter Tight', 'system-ui', 'sans-serif'],
        sans: ['Onest', 'Inter Tight', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        void: '#000000',
        surface: '#181818',
        glass: 'rgba(222, 222, 222, 0.05)',
        ink: '#F9F9F9',
        muted: '#828282',
        purple: '#BF56FF',
        violet: '#E300C6',
        cobalt: '#2400FF',
        acid: '#FFFF00',
      },
    },
  },
  plugins: [],
};
