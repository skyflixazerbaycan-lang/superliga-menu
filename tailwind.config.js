/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#05030c',
        night: '#0b0620',
        plum: '#1c0b45',
        neon: {
          cyan: '#3de8ff',
          blue: '#4d7cff',
          violet: '#9d5cff',
          magenta: '#ff3ecf',
          red: '#ff2d55',
        },
      },
      fontFamily: {
        brand: ['Orbitron', 'Chakra Petch', 'system-ui', 'sans-serif'],
        body: ['"Chakra Petch"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
