module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx,mdx}', './components/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#168447',
          hover: '#116C3A',
          text: '#222A24',
          secondary: '#4F5C52',
          muted: '#78847B',
          cream: '#F3F8F4',
          border: '#D9E7DC',
          divider: '#E6EEE8',
          accent: '#CFE6D5',
        },
      },
      fontFamily: { sans: ['Roboto Condensed', 'Roboto', 'Arial', 'sans-serif'] },
      borderRadius: { card: '12px', field: '8px', button: '8px' },
      spacing: { 18: '72px', 22: '88px' },
    },
  },
  plugins: [],
};
