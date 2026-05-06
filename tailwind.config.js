/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Brand (violet) — calibrated against the design-system colour pattern.
        // Light primary  → brand-600 = #6B58A8  (S 49.5, the saturated swatch
        //                  used on light surfaces).
        // Dark accent    → brand-300 = #C8B5F2  (S 35.1, the pastel/desaturated
        //                  lavender used on dark surfaces — the bottom row of
        //                  the swatch image).
        // The remaining shades step linearly to preserve hover/focus contrast.
        brand: {
          50: '#F5F2FC',
          100: '#EAE2F8',
          200: '#D6C5F2',
          300: '#C8B5F2',
          400: '#A488DA',
          500: '#876BC2',
          600: '#6B58A8',
          700: '#574686',
          800: '#3F3263',
          900: '#2A2244',
          950: '#181030',
        },
        // Neutral surfaces tuned for the dark mode shell. These map roughly
        // to: app bg → surface-950, sidebar/card → surface-900, hover → 800,
        // borders → 800/700, divider → 800.
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 8px rgba(15, 23, 42, 0.06)',
        card: '0 4px 16px rgba(15, 23, 42, 0.08)',
        'soft-dark': '0 2px 8px rgba(0, 0, 0, 0.45)',
        'card-dark': '0 4px 16px rgba(0, 0, 0, 0.55)',
      },
    },
  },
  plugins: [],
}
