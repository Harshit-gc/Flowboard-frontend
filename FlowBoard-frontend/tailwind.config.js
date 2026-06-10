/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eeebff',
          100: '#d8d0ff',
          500: '#5e35f0',
          600: '#4f2bdb',
          700: '#3f20c0',
        },
      },
    },
  },
  plugins: [],
}