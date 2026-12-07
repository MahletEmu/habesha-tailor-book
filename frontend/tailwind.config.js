/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        linen: '#FAF6F0',
        surface: '#FFFFFF',
        warmborder: '#EAE2D6',
        terracotta: '#D95B16',
        charcoal: '#1C1917',
        emeraldProfit: '#15803D',
        amberProgress: '#B45309',
      },
      fontFamily: {
        ethiopic: ['"Noto Sans Ethiopic"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
