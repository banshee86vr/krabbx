/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      fontFamily: {
        heading: ['"Space Grotesk Variable"', 'sans-serif'],
        sans: ['"Plus Jakarta Sans Variable"', 'system-ui', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      borderRadius: {
        'hds-xs': '4px',
        'hds-sm': '6px',
        'hds-md': '8px',
        'hds-lg': '10px',
        'hds-xl': '14px',
      },
      boxShadow: {
        'hds-surface-higher': '0 12px 32px #0005',
        'hds-surface-overlay': '0 16px 40px #0007',
      },
    },
  },
};
