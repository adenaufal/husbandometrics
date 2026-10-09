/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}', './*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Ink and paper. The board is mostly type on a neutral ground, so the
        // greys carry the design and colour is reserved for meaning.
        paper: {
          light: '#fbfbfa',
          dark: '#0c0d10',
        },
        surface: {
          light: '#ffffff',
          dark: '#15171c',
        },
        line: {
          light: '#e7e6e3',
          dark: '#24262d',
        },
        ink: {
          light: '#16181d',
          dark: '#f4f4f2',
        },
        muted: {
          light: '#71717a',
          dark: '#8b8d96',
        },
        // The single accent, used for the brand mark and the active state.
        accent: {
          DEFAULT: '#c2410c',
          soft: '#fff1e9',
          dark: '#fb923c',
        },
        // Semantic only: these three never appear as decoration.
        rising: '#15803d',
        falling: '#b91c1c',

        // --- Design directions under comparison (src/designs/*) -------------
        // Each namespace belongs to one design; none of them borrows another's.

        // Magazine: two-colour print on newsprint. Ink does almost everything;
        // vermilion is the spot colour (seal, active control, the No.1 mark).
        mag: {
          paper: '#EFEBE2', // newsprint
          band: '#E5E0D4', // a second paper tone for bands and hover
          ink: '#121110', // sumi
          'ink-2': '#3A3833',
          muted: '#67635A', // 5.0:1 on paper, 4.5:1 on band
          red: '#C92C19', // 朱 vermilion, 4.6:1 on paper, 5.4:1 under white
        },

        // Ledger: an index set like a financial table. Monochrome; colour only
        // for movement, plus a highlighter for hover and the selected row.
        ledger: {
          paper: { light: '#F5F4EF', dark: '#0F1110' },
          surface: { light: '#FFFFFF', dark: '#171A18' },
          ink: { light: '#121413', dark: '#ECEDE8' },
          muted: { light: '#666A64', dark: '#959A93' },
          // Below text contrast on purpose: hatching, rules and other marks only.
          faint: { light: '#A3A69F', dark: '#5A5F59' },
          rule: { light: '#DEDFD8', dark: '#272B28' },
          mark: { light: '#FFF0A8', dark: '#3D3815' },
          up: { light: '#0E7A4B', dark: '#4CC38A' },
          down: { light: '#C2352B', dark: '#F07167' },
        },

        // Select: a dark character-select screen. Portraits carry the colour;
        // the yellow cursor marks focus, selection and the active control.
        sel: {
          bg: '#0B0B0C',
          stage: '#111113',
          line: '#26262B',
          ink: '#F3F2EF',
          muted: '#8E8D89', // 5.9:1 on bg
          faint: '#56565B', // marks only, not text
          cursor: '#FFD23F',
          up: '#3DDC84',
          down: '#FF6B5E',
        },
      },
      fontFamily: {
        display: ['Satoshi', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        sans: ['Satoshi', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        jp: ['"M PLUS Rounded 1c"', 'ui-sans-serif', 'sans-serif'],

        // Loaded per design by useStylesheet, not in index.html.
        'mag-sans': ['Archivo', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        'mag-jp': ['"Zen Kaku Gothic New"', '"M PLUS Rounded 1c"', 'sans-serif'],
        'ledger-serif': ['Newsreader', 'Georgia', 'serif'],
        'ledger-mono': ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        'ledger-jp': ['"Shippori Mincho"', '"Hiragino Mincho ProN"', 'serif'],
        'sel-sans': ['"Mona Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        'sel-jp': ['"Dela Gothic One"', '"M PLUS Rounded 1c"', 'sans-serif'],
      },
      fontSize: {
        // The rank numeral, which is the largest type on a row.
        rank: ['2.25rem', { lineHeight: '1', letterSpacing: '-0.04em' }],
        'rank-lg': ['3.5rem', { lineHeight: '1', letterSpacing: '-0.05em' }],
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out both',
        'slide-in': 'slideIn 0.28s cubic-bezier(0.2, 0.8, 0.2, 1) both',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideIn: {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
};
