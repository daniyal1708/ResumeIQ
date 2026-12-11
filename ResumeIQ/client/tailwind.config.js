/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef5ff',
          100: '#d9e8ff',
          500: '#3978d4',
          600: '#2866bd',
          700: '#20549e',
          900: '#18385f'
        }
      },
      boxShadow: {
        soft: '0 12px 32px rgba(20, 42, 75, 0.08)',
        lift: '0 18px 40px rgba(20, 42, 75, 0.14)'
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' }
        },
        'soft-pulse': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(57, 120, 212, 0)' },
          '50%': { boxShadow: '0 0 0 6px rgba(57, 120, 212, 0.12)' }
        }
      },
      animation: {
        'fade-up': 'fade-up 500ms cubic-bezier(0.2, 0.75, 0.25, 1) both',
        'soft-pulse': 'soft-pulse 2.4s ease-in-out infinite'
      }
    }
  },
  plugins: []
};
