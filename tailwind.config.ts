import type { Config } from 'tailwindcss'

export default {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: '#1d9ed8',
          dark: '#231f20',
          light: '#ffffff'
        }
      },
      fontFamily: {
        montserrat: ['Montserrat', 'ui-sans-serif', 'system-ui'],
        playfair: ['Playfair Display', 'serif']
      }
    }
  },
  plugins: []
} satisfies Config
