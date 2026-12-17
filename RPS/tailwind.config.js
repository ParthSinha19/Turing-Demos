/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#1b2559', 2: '#47508a', 3: '#7a83b5' },
        grape: { DEFAULT: '#6c4dff', d: '#4b30d6', l: '#ece8ff' },
        sun: { DEFAULT: '#ffc93c', d: '#e6a800', l: '#fff3c9' },
        coral: { DEFAULT: '#ff5d73', d: '#d93a52', l: '#ffe3e7' },
        mint: { DEFAULT: '#1fc8b0', d: '#0e9c88', l: '#d9fbf5' },
        blueberry: { DEFAULT: '#3a86ff', l: '#dcebff' },
        cream: '#fff8e8',
        rock: '#f4a259',
        paper: '#4cc9f0',
        scissors: '#ff6b8b',
        win: '#0e9f6e',
        lose: '#e0334d',
        draw: '#b87800'
      },
      fontFamily: {
        display: ['"Baloo 2"', '"Trebuchet MS"', 'system-ui', 'sans-serif'],
        body: ['"Nunito"', '"Segoe UI"', 'system-ui', 'sans-serif']
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.23, 1, 0.32, 1)',
        'in-out-strong': 'cubic-bezier(0.77, 0, 0.175, 1)'
      }
    }
  },
  plugins: []
};
