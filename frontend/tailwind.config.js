export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f5f2ff',
          100: '#ece4ff',
          200: '#d9c9ff',
          300: '#bea4ff',
          400: '#9c74ff',
          500: '#7b47f5',
          600: '#6330db',
          700: '#5024b4',
          800: '#3e1d8c',
          900: '#2c1564',
        },
        navy: {
          900: '#111111',
          800: '#191919',
          700: '#2b2b2b',
          600: '#454545',
          500: '#6e6e6e',
        },
        accent: {
          400: '#ff9fbe',
          500: '#ff5c8a',
          600: '#e84371',
        },
        ink: '#191919',
        mist: '#fafafa',
        paper: '#ffffff',
        blush: '#fff0f4',
        sage: '#eef7f2',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 2px 10px rgba(17, 17, 17, 0.05)',
        card: '0 18px 45px -24px rgba(17, 17, 17, 0.28)',
        glow: '0 14px 30px -16px rgba(99, 48, 219, 0.55)',
        pink: '0 16px 36px -20px rgba(255, 92, 138, 0.5)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #7b47f5 0%, #9c74ff 55%, #ff7fa6 100%)',
        'navy-gradient': 'linear-gradient(160deg, #2b2b2b 0%, #191919 60%, #111111 100%)',
        'mesh':
          'radial-gradient(50% 50% at 12% 8%, rgba(123,71,245,0.08) 0%, transparent 62%), radial-gradient(40% 40% at 88% 16%, rgba(255,92,138,0.08) 0%, transparent 60%)',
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
