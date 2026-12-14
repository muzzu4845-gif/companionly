/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f3efff',
          100: '#e7dfff',
          200: '#cfc0ff',
          300: '#b39dff',
          400: '#9169ff',
          500: '#6C3CE9',
          600: '#5a2fd0',
          700: '#4824a8',
          800: '#372080',
          900: '#291a5c',
        },
        navy: {
          900: '#0E0C1B',
          800: '#151326',
          700: '#1F1B35',
          600: '#2A2544',
          500: '#3A3459',
        },
        accent: {
          400: '#FF86B3',
          500: '#FF5C9A',
          600: '#EC3E80',
        },
        ink: '#151326',
        mist: '#F8F8FC',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 10px 30px -12px rgba(21, 19, 38, 0.15)',
        card: '0 18px 40px -24px rgba(21, 19, 38, 0.25)',
        glow: '0 20px 60px -20px rgba(108, 60, 233, 0.55)',
        pink: '0 20px 50px -24px rgba(255, 92, 154, 0.6)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(120deg, #6C3CE9 0%, #9169FF 45%, #FF5C9A 100%)',
        'navy-gradient': 'linear-gradient(160deg, #1F1B35 0%, #151326 60%, #0E0C1B 100%)',
        'mesh':
          'radial-gradient(60% 60% at 15% 10%, rgba(108,60,233,0.30) 0%, transparent 60%), radial-gradient(50% 50% at 85% 20%, rgba(255,92,154,0.25) 0%, transparent 60%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: 0, transform: 'translateY(14px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        pulseSoft: {
          '0%,100%': { opacity: 0.55 },
          '50%': { opacity: 1 },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        shimmer: 'shimmer 1.6s infinite',
        float: 'float 6s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 2.4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
