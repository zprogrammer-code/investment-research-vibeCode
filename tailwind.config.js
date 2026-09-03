/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0b0e14',
        surface: {
          DEFAULT: '#151922',
          elevated: '#1a1f2b',
          muted: '#10141d',
          border: 'rgba(255, 255, 255, 0.08)',
        },
        primary: '#f1f5f9',
        secondary: '#94a3b8',
      },
      letterSpacing: {
        reading: '0.015em',
      },
      lineHeight: {
        reading: '1.6',
      },
      borderColor: {
        hairline: 'rgba(255, 255, 255, 0.08)',
      },
    },
  },
  plugins: [],
};
