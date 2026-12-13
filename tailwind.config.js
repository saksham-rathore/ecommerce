/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#FFFFFF',
        surface: '#FFFFFF',
        'surface-muted': '#F5F5F5',
        obsidian: '#1A1A1A',
        charcoal: '#333333',
        ash: '#777777',
        hairline: '#E6E6E6',
        terracotta: '#9B7544',
        sage: '#9B7544',
        gold: '#AA8561',
      },
    },
  },
  plugins: [],
};
