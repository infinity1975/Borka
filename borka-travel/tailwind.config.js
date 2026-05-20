/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Inter',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'sans-serif',
        ],
      },
      colors: {
        brand: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#bcd9ff',
          300: '#8dc0ff',
          400: '#579dff',
          500: '#2f7bff',
          600: '#1b5ef5',
          700: '#1649d1',
          800: '#173ea4',
          900: '#173a82',
        },
      },
      boxShadow: {
        card: '0 8px 30px rgba(15, 23, 42, 0.08)',
        glow: '0 10px 40px -10px rgba(47, 123, 255, 0.55)',
      },
      backgroundImage: {
        'hero-gradient':
          'radial-gradient(1200px 600px at 20% -10%, rgba(47,123,255,0.35), transparent 60%), radial-gradient(900px 500px at 90% 10%, rgba(143, 94, 255, 0.30), transparent 60%), linear-gradient(180deg, #0b1020 0%, #0b1020 100%)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out both',
        'slide-up': 'slideUp 0.5s ease-out both',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: 0 },
          '100%': { opacity: 1 },
        },
        slideUp: {
          '0%': { opacity: 0, transform: 'translateY(8px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
