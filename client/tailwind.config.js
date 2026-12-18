/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary:      'var(--btn-bg)',
        secondary:    '#16a34a',
        dark:         'var(--bg-canvas)',
        canvas:       'var(--bg-canvas)',
        card:         'var(--bg-card)',
        stone:        'var(--bg-stone)',
        'stone-soft': 'var(--bg-stone-soft)',
        ink:          'var(--text-ink)',
        muted:        'var(--text-muted)',
        border:       'var(--border-hairline)',
        cta:          'var(--btn-bg)',
        'cta-ink':    'var(--btn-text)',
      },
      fontFamily: {
        display: ['Orbitron', 'Space Grotesk', 'sans-serif'],
        sans:    ['Space Grotesk', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
