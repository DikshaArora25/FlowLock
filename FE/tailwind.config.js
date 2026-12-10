/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  darkMode: ['selector', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        flow: {
          primary: 'var(--bg-primary)',
          secondary: 'var(--bg-secondary)',
          card: 'var(--bg-card)',
          'card-hover': 'var(--bg-card-hover)',
          glass: 'var(--bg-glass)',
          border: 'var(--border-color)',
          'border-hover': 'var(--border-color-hover)',
          main: 'var(--text-main)',
          muted: 'var(--text-muted)',
          dim: 'var(--text-dim)',
          accent: 'var(--accent-primary)',
          'accent-hover': 'var(--accent-primary-hover)',
          cyan: 'var(--accent-secondary)',
          backlog: 'var(--status-backlog)',
          todo: 'var(--status-todo)',
          progress: 'var(--status-in-progress)',
          done: 'var(--status-done)',
          locked: 'var(--status-locked)',
          'prio-high': 'var(--priority-high)',
          'prio-medium': 'var(--priority-medium)',
          'prio-low': 'var(--priority-low)'
        }
      },
      fontFamily: {
        sans: [
          'Inter',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'Roboto',
          'Helvetica',
          'Arial',
          'sans-serif'
        ]
      },
      boxShadow: {
        'flow-sm': 'var(--shadow-sm)',
        'flow-md': 'var(--shadow-md)',
        'flow-lg': 'var(--shadow-lg)',
        'flow-glow': 'var(--shadow-glow)'
      }
    }
  },
  plugins: []
};
