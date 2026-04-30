/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        dark: {
          50: '#e8eaed',
          100: '#bfc4cc',
          200: '#959dab',
          300: '#6b778a',
          400: '#4a5568',
          500: '#2d3748',
          600: '#1e2a3a',
          700: '#151f2e',
          800: '#0f172a',
          900: '#0a0f1a',
          950: '#060a12',
        },
        accent: {
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
        }
      },
      animation: {
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'bounce-dot': 'bounce 1.4s infinite ease-in-out both',
      },
    },
  },
  plugins: [],
}
