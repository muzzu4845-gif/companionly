/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f6f4ff',
          100: '#ece8ff',
          200: '#d9d2ff',
          300: '#beb0ff',
          400: '#9a84ff',
          500: '#6f56e5',
          600: '#5a3fd1',
          700: '#472fae',
          800: '#37268a',
          900: '#2a1f63',
        },
        navy: {
          900: '#171427',
          800: '#1f1b33',
          700: '#2a2542',
          600: '#3a3558',
          500: '#5a5672',
        },
        accent: {
          400: '#ffb3c9',
          500: '#ff7fa8',
          600: '#ea5e8b',
        },
        ink: '#1f1b33',
        mist: '#fbf8f5',
        paper: '#fffdfb',
        blush: '#fff1f5',
        sage: '#eef6f1',
      },
      fontFamily: {
        display: ['"DM Serif Display"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 10px 30px -16px rgba(31, 27, 51, 0.16)',
        card: '0 22px 50px -28px rgba(31, 27, 51, 0.28)',
        glow: '0 18px 45px -20px rgba(111, 86, 229, 0.42)',
        pink: '0 20px 45px -24px rgba(255, 127, 168, 0.45)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(125deg, #5a3fd1 0%, #7a63ea 48%, #ff8bb0 100%)',
        'navy-gradient': 'linear-gradient(160deg, #2a2442 0%, #1f1b33 58%, #171427 100%)',
        'mesh':
          'radial-gradient(55% 55% at 12% 10%, rgba(111,86,229,0.18) 0%, transparent 62%), radial-gradient(45% 45% at 88% 18%, rgba(255,127,168,0.16) 0%, transparent 60%), radial-gradient(40% 40% at 50% 100%, rgba(238,246,241,0.9) 0%, transparent 70%)',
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
