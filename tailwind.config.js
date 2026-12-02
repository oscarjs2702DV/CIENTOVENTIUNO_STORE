/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0a0a0a',
        plum: '#310A5D',
        grape: '#8A2BE2',
        grapeDark: '#6D1FB8',
        chalk: '#e0e0e0',
      },
      fontFamily: {
        display: ['"Bebas Neue"', 'sans-serif'],
        script: ['"The Nautigal"', 'cursive'],
        body: ['Inter', 'sans-serif'],
      },
      letterSpacing: {
        widest2: '0.15em',
        widest3: '0.25em',
      },
      keyframes: {
        slideIn: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        riseUp: {
          '0%': { opacity: '0', transform: 'translateY(24px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        logoIn: {
          '0%': { opacity: '0', transform: 'scale(0.8) rotate(-8deg)' },
          '100%': { opacity: '1', transform: 'scale(1) rotate(0)' },
        },
        promoIn: {
          '0%': { opacity: '0', transform: 'translateY(30px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        floaty: {
          '0%, 100%': { transform: 'translateY(0) rotate(-4deg)' },
          '50%': { transform: 'translateY(-6px) rotate(3deg)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-7px)' },
          '40%, 80%': { transform: 'translateX(7px)' },
        },
      },
      animation: {
        slideIn: 'slideIn 0.35s ease-out',
        fadeIn: 'fadeIn 0.3s ease-out',
        riseUp: 'riseUp 0.8s ease-out forwards',
        shake: 'shake 0.45s ease-in-out',
        logoIn: 'logoIn 0.8s ease-out both',
        promoIn: 'promoIn 0.6s cubic-bezier(0.2, 0.8, 0.2, 1) both',
        floaty: 'floaty 3.5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
