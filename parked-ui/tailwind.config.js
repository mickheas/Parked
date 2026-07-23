/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Geist', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono"', '"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        // ── Core design tokens ──────────────────────────────────────────────
        void:            'var(--void)',
        surface:         'var(--surface)',
        'surface-sunken':'var(--surface-sunken)',
        ink:             'var(--ink)',
        'ink-muted':     'var(--ink-muted)',
        'ink-faint':     'var(--ink-faint)',

        // ── Status signals ──────────────────────────────────────────────────
        signal:  'var(--signal)',
        vacant:  'var(--vacant)',
        caution: 'var(--caution)',
        alert:   'var(--alert)',

        // ── Semantic aliases (used throughout pages/components) ─────────────
        background: 'var(--void)',
        foreground: 'var(--ink)',

        border: {
          DEFAULT: 'var(--border)',
          strong:  'var(--border-strong)',
        },

        card: {
          DEFAULT:    'var(--surface)',
          foreground: 'var(--ink)',
        },
        muted: {
          DEFAULT:    'var(--surface-sunken)',
          foreground: 'var(--ink-muted)',
        },
        popover: {
          DEFAULT:    'var(--surface)',
          foreground: 'var(--ink)',
        },
        primary: {
          DEFAULT:    'var(--ink)',
          foreground: 'var(--void)',
        },
        secondary: {
          DEFAULT:    'var(--surface-sunken)',
          foreground: 'var(--ink-muted)',
        },

        // ── Semantic status colors ──────────────────────────────────────────
        destructive: {
          DEFAULT:    'var(--alert)',
          foreground: '#fff',
        },
        success: {
          DEFAULT:    'var(--vacant)',
          foreground: '#fff',
        },
        warning: {
          DEFAULT:    'var(--caution)',
          foreground: '#fff',
        },
        info: {
          DEFAULT:    'var(--signal)',
          foreground: '#fff',
        },
      },

      borderRadius: {
        sm:   'var(--radius-sm)',
        md:   'var(--radius-md)',
        lg:   'var(--radius-lg)',
        full: 'var(--radius-full)',
        // Keep standard TW sizes as well
        DEFAULT: 'var(--radius-sm)',
        xl:  '12px',
        '2xl': '16px',
        '3xl': '24px',
      },

      transitionTimingFunction: {
        'ease-out-custom': 'cubic-bezier(0.22, 1, 0.36, 1)',
      },

      animation: {
        'fade-in':  'fadeIn 0.35s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'slide-in': 'slideIn 0.3s cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'slide-up': 'slideUp 0.3s cubic-bezier(0.22, 1, 0.36, 1) forwards',
      },

      keyframes: {
        fadeIn: {
          '0%':   { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideIn: {
          '0%':   { transform: 'translateX(-12px)', opacity: '0' },
          '100%': { transform: 'translateX(0)',     opacity: '1' },
        },
        slideUp: {
          '0%':   { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)',    opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
