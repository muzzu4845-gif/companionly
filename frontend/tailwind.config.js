export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#effaf6',
          100: '#d8f3ea',
          200: '#b4e6d8',
          300: '#82d2bf',
          400: '#4cb8a1',
          500: '#2a9d85',
          600: '#1d7f6c',
          700: '#196557',
          800: '#175248',
          900: '#14443c',
        },
        navy: {
          900: '#161513',
          800: '#1f1d1a',
          700: '#33302b',
          600: '#5a554d',
          500: '#80796e',
        },
        accent: {
          400: '#ff9b82',
          500: '#f26b4e',
          600: '#dd5237',
        },
        ink: '#1f1d1a',
        mist: '#f6f2ec',
        paper: '#fffdf9',
        blush: '#fff1ec',
        sage: '#ecf5f0',
      },
      fontFamily: {
        display: ['"Fraunces"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '4xl': '2rem',
      },
      boxShadow: {
        soft: '0 2px 10px rgba(31, 29, 26, 0.05)',
        card: '0 20px 46px -26px rgba(31, 29, 26, 0.32)',
        glow: '0 14px 30px -16px rgba(29, 127, 108, 0.55)',
        pink: '0 16px 36px -20px rgba(242, 107, 78, 0.5)',
      },
      backgroundImage: {
        'brand-gradient': 'linear-gradient(135deg, #196557 0%, #2a9d85 58%, #f26b4e 100%)',
        'navy-gradient': 'linear-gradient(160deg, #33302b 0%, #1f1d1a 60%, #161513 100%)',
        'mesh':
          'radial-gradient(50% 50% at 10% 6%, rgba(42,157,133,0.13) 0%, transparent 62%), radial-gradient(40% 40% at 90% 14%, rgba(242,107,78,0.12) 0%, transparent 60%)',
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
