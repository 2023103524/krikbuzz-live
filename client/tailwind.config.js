/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        krik: {
          green: '#009270',
          dark: '#007358',
        },
      },
    },
  },
  plugins: [],
};
