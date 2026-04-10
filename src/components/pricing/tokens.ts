/**
 * Pricing Header Design Tokens
 *
 * Unified token system for the "Transparent Treatment Pricing" header.
 * All typography, colour, spacing, shadow, radius, and interaction tokens
 * are centralised here so every sub-component references one source.
 *
 * Derives authority from DESIGN.md Canonical Token Registry.
 */

/* ── Colour palette ─────────────────────────────────────────────── */

export const color = {
    /* Brand plum scale */
    plumDeep: '#775262',
    plumDark: '#5B3B4A',
    plumDarker: '#3F212E',
    plumLight: '#977C89',
    plumSoft: '#AE919D',
    plumMidDark: '#866877',

    /* Warm surfaces */
    surfaceWarm1: '#FFFDFA',
    surfaceWarm2: '#FCF8F2',
    surfaceWarm3: '#FAF5EE',

    /* Champagne accents */
    champagne: '#CEA378',
    champagneDark: '#B8845A',

    /* Text semantic */
    textPrimary: '#2E192B',
    textSecondary: 'rgba(46,25,43,0.82)',
    textMuted: 'rgba(46,25,43,0.55)',
    textHeading: '#3F212E',
    textLabel: '#866877',
    textBody: '#5B3B4A',

    /* Glass / UI surface */
    glassWhite10: 'rgba(255,255,255,0.1)',
    glassWhite42: 'rgba(255,255,255,0.42)',
    glassWhite92: 'rgba(255,255,255,0.92)',
    borderGlass: 'rgba(206,163,120,0.18)',
    borderPlum: 'rgba(119,82,98,0.15)',
    borderPlumStrong: 'rgba(174,145,157,0.25)',

    /* Interaction */
    activeCardBg: 'linear-gradient(145deg,rgba(119,82,98,0.12) 0%,rgba(174,145,157,0.08) 100%)',
    activeCardBorder: 'rgba(119,82,98,0.35)',
    hoverCardBg: 'rgba(174,145,157,0.08)',
    focusRing: 'rgba(119,82,98,0.30)',

    /* Info card surface */
    cardSurface: 'linear-gradient(145deg,rgba(255,253,250,0.92) 0%,rgba(245,237,228,0.76) 100%)',
    cardBorder: 'rgba(174,145,157,0.22)',
    cardShadow: 'inset 0 1px 0 rgba(255,255,255,0.74), 0 4px 14px -10px rgba(63,33,46,0.12)',

    /* Panel surface */
    panelBg:
        'linear-gradient(145deg,rgba(250,248,245,0.97) 0%,rgba(246,240,236,0.95) 60%,rgba(243,237,231,0.93) 100%)',
    panelBorder: 'rgba(174,145,157,0.25)',
    panelShadow:
        '0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)',

    /* Shimmer lines */
    shimmerTop:
        'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.5) 40%,rgba(119,82,98,0.4) 60%,transparent 100%)',
    shimmerBottom:
        'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.4) 40%,rgba(119,82,98,0.3) 60%,transparent 100%)',

    /* Badge / pill */
    pillBg: 'rgba(174,145,157,0.14)',
    pillBorder: 'rgba(119,82,98,0.14)',
    activePillBg: 'rgba(119,82,98,0.18)',
    activePillBorder: 'rgba(119,82,98,0.32)',
} as const;

/* ── Typography ─────────────────────────────────────────────────── */

export const typography = {
    fontFamily: {
        display:
            "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif",
        body: "'Proxima Nova', var(--font-body), sans-serif",
        mono: "var(--font-montserrat), 'Montserrat', var(--font-ibm-plex-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
    },
    /* Sizes: mobile → lg breakpoint */
    title: {
        fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
        fontWeight: 700,
        lineHeight: 1.1,
        letterSpacing: '-0.03em',
    },
    subtitle: {
        fontSize: 'clamp(0.875rem, 1.5vw, 0.9375rem)',
        fontWeight: 400,
        lineHeight: 1.6,
        letterSpacing: '0.01em',
    },
    eyebrow: {
        fontSize: '0.625rem', // 10px
        fontWeight: 700,
        lineHeight: 1.4,
        letterSpacing: '0.18em',
        textTransform: 'uppercase' as const,
    },
    cardLabel: {
        fontSize: '0.625rem', // 10px
        fontWeight: 700,
        lineHeight: 1.4,
        letterSpacing: '0.18em',
        textTransform: 'uppercase' as const,
    },
    cardValue: {
        fontSize: 'clamp(1rem, 1.5vw, 1.2rem)',
        fontWeight: 900,
        lineHeight: 1,
    },
    cardDetail: {
        fontSize: 'clamp(0.625rem, 1vw, 0.6875rem)',
        fontWeight: 400,
        lineHeight: 1.5,
    },
    doctorName: {
        fontSize: '0.8125rem', // 13px
        fontWeight: 600,
        lineHeight: 1.3,
        letterSpacing: '-0.01em',
    },
    doctorSpec: {
        fontSize: '0.6875rem', // 11px
        fontWeight: 500,
        lineHeight: 1.4,
        letterSpacing: '0.02em',
    },
    searchInput: {
        fontSize: '0.875rem', // 14px
        fontWeight: 400,
        lineHeight: 1.5,
    },
} as const;

/* ── Spacing (4px grid) ──────────────────────────────────────────── */

export const spacing = {
    xs: '0.25rem', // 4px
    sm: '0.5rem', // 8px
    md: '0.75rem', // 12px
    lg: '1rem', // 16px
    xl: '1.25rem', // 20px
    '2xl': '1.5rem', // 24px
    '3xl': '2rem', // 32px
    '4xl': '2.5rem', // 40px
    '5xl': '3rem', // 48px

    /* Panel-specific */
    panelPx: { default: '1rem', sm: '1.5rem', lg: '2rem' },
    panelPy: { default: '1.25rem', sm: '1.5rem', lg: '1.75rem' },
    gap: { default: '0.75rem', sm: '1rem', lg: '1.25rem' },
} as const;

/* ── Radii ──────────────────────────────────────────────────────── */

export const radius = {
    sm: '0.75rem', // 12px — buttons, inputs
    md: '1rem', // 16px — cards
    lg: '1.25rem', // 20px — card inner
    xl: '1.4rem', // 22px — stat cards
    '2xl': '2rem', // 32px — panel outer
    full: '9999px', // pills, avatars
} as const;

/* ── Shadows ────────────────────────────────────────────────────── */

export const shadow = {
    card: 'inset 0 1px 0 rgba(255,255,255,0.74), 0 4px 14px -10px rgba(63,33,46,0.12)',
    cardHover: 'inset 0 1px 0 rgba(255,255,255,0.80), 0 8px 20px -8px rgba(63,33,46,0.18)',
    cardActive: 'inset 0 1px 0 rgba(255,255,255,0.60), 0 2px 8px -4px rgba(119,82,98,0.22)',
    panel: '0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)',
    avatar: '0 0 0 2px rgba(174,145,157,0.35), 0 0 0 1px rgba(119,82,98,0.15)',
    avatarActive:
        '0 0 0 3px rgba(119,82,98,0.45), 0 0 0 1px rgba(63,33,46,0.2), 0 4px 12px -4px rgba(119,82,98,0.20)',
    dropdown:
        '0 16px 40px -8px rgba(63,33,46,0.18), 0 4px 12px -4px rgba(63,33,46,0.08), inset 0 1px 0 rgba(255,255,255,0.7)',
} as const;

/* ── Transitions ────────────────────────────────────────────────── */

export const transition = {
    fast: 'all 150ms cubic-bezier(0.22,0.61,0.36,1)',
    normal: 'all 200ms cubic-bezier(0.22,0.61,0.36,1)',
    slow: 'all 300ms cubic-bezier(0.22,0.61,0.36,1)',
    spring: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as [number, number, number, number] },
    expandCollapse: {
        duration: 0.25,
        ease: [0.22, 0.61, 0.36, 1] as [number, number, number, number],
    },
} as const;

/* ── Backdrop / Glass ────────────────────────────────────────────── */

export const glass = {
    blur: 'blur(12px) saturate(160%)',
    blurStrong: 'blur(24px) saturate(145%) brightness(1.01)',
} as const;

/* ── Breakpoints (reference, actual breakpoints are Tailwind's) ─── */

export const breakpoint = {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
} as const;

/* ── Doctor avatar sizing ────────────────────────────────────────── */

export const doctorCard = {
    avatarSize: { default: 56, sm: 64, lg: 72 },
    avatarSizeSelected: { default: 60, sm: 68, lg: 76 },
    gap: '0.75rem',
    maxVisible: 8,
    scrollThreshold: 6,
} as const;

/* ── Iconography ─────────────────────────────────────────────────── */

export const icon = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
    color: color.plumDeep,
    mutedColor: color.plumSoft,
} as const;

/* ── CSS custom property map (injected once) ─────────────────────── */

export const cssVarMap = {
    '--ph-plum-deep': color.plumDeep,
    '--ph-plum-dark': color.plumDark,
    '--ph-plum-darker': color.plumDarker,
    '--ph-plum-light': color.plumLight,
    '--ph-plum-soft': color.plumSoft,
    '--ph-text-heading': color.textHeading,
    '--ph-text-label': color.textLabel,
    '--ph-text-body': color.textBody,
    '--ph-border-glass': color.borderGlass,
    '--ph-border-plum': color.borderPlum,
    '--ph-focus-ring': color.focusRing,
    '--ph-radius-sm': radius.sm,
    '--ph-radius-md': radius.md,
    '--ph-radius-lg': radius.lg,
    '--ph-radius-xl': radius.xl,
    '--ph-radius-2xl': radius['2xl'],
    '--ph-shadow-card': shadow.card,
    '--ph-shadow-panel': shadow.panel,
    '--ph-transition-fast': '150ms cubic-bezier(0.22,0.61,0.36,1)',
    '--ph-transition-normal': '200ms cubic-bezier(0.22,0.61,0.36,1)',
} as const;
