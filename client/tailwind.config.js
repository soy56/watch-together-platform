export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: {
          dark: '#0a0a0c',
          card: '#13131f',
          'card-hover': '#1c1c2e',
        },
        primary: {
          DEFAULT: '#6366f1',
          glow: 'rgba(99, 102, 241, 0.4)',
        },
        secondary: {
          DEFAULT: '#ec4899',
          glow: 'rgba(236, 72, 153, 0.4)',
        },
        accent: '#8b5cf6',
      },
      fontFamily: {
        sans: ['Outfit', 'sans-serif'],
        outfit: ['Outfit', 'sans-serif'],
      },
    },
  },
  plugins: [],
}