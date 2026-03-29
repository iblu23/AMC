/* eslint-disable react-refresh/only-export-components */
import type { Metadata, Viewport } from 'next';
import { Cormorant, Poltawski_Nowy, Lato } from 'next/font/google';
import '../index.css';
import { headers } from 'next/headers';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { SEO_CONFIG } from '@/lib/seoConfig';

const headingFont = Poltawski_Nowy({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-poltawski-nowy',
});

const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['100', '300', '400', '700', '900'],
    display: 'swap',
    preload: false,
    variable: '--font-lato',
});

const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-cormorant',
});

const ROOT_SOCIAL_IMAGE = {
    url: '/og-logo-card.png',
    width: 1200,
    height: 630,
    alt: 'Art Medical Center logo',
} as const;

const ROOT_CHAT_ICON = {
    url: '/Kwiatek.png',
    width: 222,
    height: 205,
    alt: 'Art Medical Center brand icon',
} as const;

/**
 * Comprehensive inline critical CSS for above-fold rendering.
 *
 * This inlines:
 * 1. CSS custom properties (color palette, font tokens, fluid scales)
 * 2. Base reset & typography (html, body, headings, paragraphs)
 * 3. Above-fold layout primitives (flex, grid, positioning, z-index)
 * 4. Hero section glassmorphism (rounded panels, backdrop-blur, gradients)
 * 5. Header navigation skeleton (fixed, flex, glassmorphic pills)
 * 6. Critical animations (reveal, pulse, gradient)
 *
 * Goal: enable meaningful first paint from inline styles alone,
 * before external CSS files finish downloading (saves ~1.4s FCP).
 */
const CRITICAL_ABOVE_FOLD_CSS = `
:root{
--background:280 20% 90%/0;--foreground:280 35% 12%;
--primary:310 30% 14%;--primary-foreground:0 0% 100%;
--secondary:38 40% 85%;--secondary-foreground:280 30% 12%;
--muted:38 15% 88%;--muted-foreground:280 20% 25%;
--accent:280 35% 55%;--accent-foreground:0 0% 100%;
--card:0 0% 100%/0.6;--card-foreground:280 35% 12%;
--border:40 35% 72%;--warm:40 50% 65%;--warm-foreground:280 35% 12%;
--primary-rgb:45,32,44;--primary-foreground-rgb:255,255,255;
--accent-rgb:165,143,164;--warm-rgb:204,172,89;
--foreground-rgb:46,31,61;--border-rgb:200,183,148;
--beige-richest-rgb:206,162,119;--beige-orchid-rgb:225,199,220;
--beige-plum-rgb:216,175,206;--beige-iris-rgb:232,226,240;
--beige-cashmere-rgb:229,221,227;
--font-heading:var(--font-poltawski-nowy),serif;
--font-body:var(--font-lato),sans-serif;
--font-accent:var(--font-cormorant),serif;
--fluid-5xl:clamp(2rem,1.4rem + 3vw,3rem);
--fluid-6xl:clamp(2.25rem,1.5rem + 3.75vw,3.75rem);
--fluid-7xl:clamp(2.5rem,1.5rem + 5vw,4.5rem);
--container-gutter:clamp(0.75rem,0.5rem + 2vw,5rem);
--app-vh:100vh;
--amc-glass-max-blur:24px;
--amc-glass-max-layers:4;
--amc-glass-pseudo-fallback:0;
--motion-duration-micro-fast:140ms;
--motion-duration-micro:180ms;
--motion-duration-micro-slow:220ms;
--motion-duration-reveal-fast:260ms;
--motion-duration-reveal:340ms;
--motion-duration-reveal-slow:420ms;
--motion-ease-standard:cubic-bezier(0.22,0.61,0.36,1);
--motion-ease-entrance:cubic-bezier(0.16,1,0.3,1)
}
@supports(height:100dvh){:root{--app-vh:100dvh}}
html[data-browser-engine="gecko"]{--amc-glass-max-blur:8px;--amc-glass-max-layers:1;--amc-glass-pseudo-fallback:1}
html[data-browser-engine="webkit"]{--amc-glass-max-blur:12px;--amc-glass-max-layers:2;--amc-glass-pseudo-fallback:1}
html[data-browser-engine="blink"]{--amc-glass-max-blur:24px;--amc-glass-max-layers:4;--amc-glass-pseudo-fallback:0}
.glass-frosted{-webkit-backdrop-filter:blur(var(--amc-glass-max-blur)) saturate(1.2);backdrop-filter:blur(var(--amc-glass-max-blur)) saturate(1.2)}
html[data-browser-engine="gecko"] .glass-heavy,html[data-browser-engine="webkit"] .glass-heavy{-webkit-backdrop-filter:none;backdrop-filter:none}
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-size-adjust:100%;-webkit-text-size-adjust:100%;min-height:100%}
body{margin:0;min-height:100vh;min-height:100dvh;background:transparent;color:hsl(var(--foreground));font-family:var(--font-body,sans-serif);font-weight:var(--font-body-weight,400);-webkit-tap-highlight-color:transparent;overscroll-behavior-y:contain}
h1,h2,h3,h4,h5,h6{font-family:var(--font-heading,serif);font-weight:var(--font-heading-weight,600);line-height:var(--font-heading-line-height,1.2);letter-spacing:var(--font-heading-letter-spacing,0);text-transform:var(--font-heading-text-transform,none);color:hsl(var(--heading-color,var(--foreground)))}
h1{font-size:var(--fluid-7xl,2.25rem)}
p{font-weight:var(--font-body-weight,400);line-height:var(--font-body-line-height,1.6);color:hsl(var(--body-color,var(--foreground)))}
img{max-width:100%;height:auto}
img[width][height]{height:auto}
#start{position:relative;min-height:100vh;min-height:100dvh}
.min-h-screen{min-height:100vh;min-height:var(--app-vh)}
.relative{position:relative}.absolute{position:absolute}.fixed{position:fixed}
.isolate{isolation:isolate}
.inset-0{inset:0}.inset-x-0{left:0;right:0}
.z-0{z-index:0}.z-10{z-index:10}.z-20{z-index:20}.z-30{z-index:30}.z-40{z-index:40}.z-50{z-index:50}
.flex{display:flex}.inline-flex{display:inline-flex}
.items-center{align-items:center}.justify-center{justify-content:center}
.flex-col{flex-direction:column}
.text-center{text-align:center}
.w-full{width:100%}.h-full{height:100%}
.mx-auto{margin-left:auto;margin-right:auto}
.pointer-events-none{pointer-events:none}.pointer-events-auto{pointer-events:auto}
.overflow-hidden{overflow:hidden}
.bg-transparent{background-color:transparent}
.border{border-width:1px}.border-transparent{border-color:transparent}
.rounded-full{border-radius:9999px}
.rounded-2xl{border-radius:1rem}
.rounded-3xl{border-radius:1.5rem}
.rounded-\\[2\\.5rem\\]{border-radius:2.5rem}
.shadow-2xl{box-shadow:0 25px 50px -12px rgba(0,0,0,.25)}
.backdrop-blur-\\[24px\\]{-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px)}
.backdrop-blur-md{-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.backdrop-blur-sm{-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
.border-white\\/30{border-color:rgba(255,255,255,.3)}
.border-white\\/20{border-color:rgba(255,255,255,.2)}
.bg-gradient-to-br{background-image:linear-gradient(to bottom right,var(--tw-gradient-stops))}
.bg-gradient-to-r{background-image:linear-gradient(to right,var(--tw-gradient-stops))}
.from-white\\/45{--tw-gradient-from:rgba(255,255,255,.45);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-to,rgba(255,255,255,0))}
.via-white\\/30{--tw-gradient-via:rgba(255,255,255,.3);--tw-gradient-stops:var(--tw-gradient-from),var(--tw-gradient-via),var(--tw-gradient-to,rgba(255,255,255,0))}
.to-white\\/40{--tw-gradient-to:rgba(255,255,255,.4)}
.text-foreground{color:hsl(var(--foreground))}
.bg-clip-text{-webkit-background-clip:text;background-clip:text}
.text-transparent{color:transparent}
.opacity-50{opacity:.5}
.transition-all{transition-property:all;transition-timing-function:cubic-bezier(.4,0,.2,1);transition-duration:.15s}
.duration-300{transition-duration:.3s}.duration-500{transition-duration:.5s}
.pt-0{padding-top:0}.pt-32{padding-top:8rem}.pb-20{padding-bottom:5rem}
.px-4{padding-left:1rem;padding-right:1rem}
.px-6{padding-left:1.5rem;padding-right:1.5rem}
.py-10{padding-top:2.5rem;padding-bottom:2.5rem}
.p-px{padding:1px}
.mb-8{margin-bottom:2rem}
.gap-2{gap:.5rem}.gap-3{gap:.75rem}.gap-4{gap:1rem}
.space-y-8>:not([hidden])~:not([hidden]){margin-top:2rem}
.text-xs{font-size:.75rem;line-height:1rem}
.text-sm{font-size:.875rem;line-height:1.25rem}
.text-base{font-size:1rem;line-height:1.5rem}
.text-lg{font-size:1.125rem;line-height:1.75rem}
.text-5xl{font-size:3rem;line-height:1}
.font-medium{font-weight:500}.font-semibold{font-weight:600}.font-light{font-weight:300}
.uppercase{text-transform:uppercase}
.tracking-tight{letter-spacing:-.025em}
.tracking-wide{letter-spacing:.025em}
.tracking-widest{letter-spacing:.1em}
.tracking-\\[0\\.15em\\]{letter-spacing:.15em}
.tracking-\\[0\\.25em\\]{letter-spacing:.25em}
.leading-relaxed{line-height:1.625}
.leading-\\[0\\.9\\]{line-height:.9}
.max-w-2xl{max-width:42rem}
.max-w-\\[1600px\\]{max-width:1600px}
.selection\\:bg-primary\\/20 ::selection{background-color:rgba(var(--primary-rgb),.2)}
.selection\\:text-primary ::selection{color:hsl(var(--primary))}
.animate-pulse{animation:pulse 2s cubic-bezier(.4,0,.6,1) infinite}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
.animate-gradient{animation:gradient 6s ease infinite;background-size:200% auto}
@keyframes gradient{0%{background-position:0 50%}50%{background-position:100% 50%}100%{background-position:0 50%}}
@media(min-width:640px){.sm\\:px-6{padding-left:1.5rem;padding-right:1.5rem}.sm\\:px-10{padding-left:2.5rem;padding-right:2.5rem}.sm\\:py-12{padding-top:3rem;padding-bottom:3rem}.sm\\:text-6xl{font-size:3.75rem;line-height:1}}
@media(min-width:768px){.md\\:px-8{padding-left:2rem;padding-right:2rem}.md\\:py-16{padding-top:4rem;padding-bottom:4rem}.md\\:text-7xl{font-size:4.5rem;line-height:1}.md\\:text-xl{font-size:1.25rem;line-height:1.75rem}}
@media(min-width:1024px){.lg\\:px-12{padding-left:3rem;padding-right:3rem}.lg\\:text-8xl{font-size:6rem;line-height:1}}
@media(min-width:1280px){.xl\\:px-16{padding-left:4rem;padding-right:4rem}}
@media(min-width:1536px){.\\32xl\\:px-20{padding-left:5rem;padding-right:5rem}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
@keyframes heroLineScale{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes heroFadeScale{from{opacity:0;transform:scale(.8)}to{opacity:1;transform:scale(1)}}
@keyframes heroFadeIn{from{opacity:0}to{opacity:1}}
@keyframes heroSlideUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
`;

export const metadata: Metadata = {
    metadataBase: new URL(SEO_CONFIG.siteUrl),
    icons: {
        icon: [
            { url: '/favicon.ico', sizes: 'any' },
            { url: '/Kwiatek.png', sizes: '222x205', type: 'image/png' },
            { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
            { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
            { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
        ],
        shortcut: '/favicon.ico',
        apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    },
    title: {
        default: 'Art Medical Center – Plastic Surgery & Aesthetic Medicine Szczecin',
        template: '%s | Art Medical Center',
    },
    description:
        'Board-certified plastic surgery and aesthetic medicine at Art Medical Center AMC in Szczecin, Poland. Rhinoplasty, breast augmentation, facelift, and more.',
    manifest: '/manifest.json',
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
        },
    },
    openGraph: {
        type: 'website',
        siteName: 'Art Medical Center',
        locale: 'pl_PL',
        alternateLocale: ['en_US', 'de_DE'],
        title: 'Art Medical Center – Chirurgia Plastyczna i Medycyna Estetyczna Szczecin',
        description:
            'Profesjonalna klinika chirurgii plastycznej i medycyny estetycznej w Szczecinie. Korekcja nosa, powiększanie piersi, liposukcja – zapraszamy.',
        images: [ROOT_SOCIAL_IMAGE, ROOT_CHAT_ICON],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'Art Medical Center – Chirurgia Plastyczna i Medycyna Estetyczna Szczecin',
        description:
            'Profesjonalna klinika chirurgii plastycznej i medycyny estetycznej w Szczecinie.',
        images: [ROOT_SOCIAL_IMAGE.url, ROOT_CHAT_ICON.url],
    },
    verification: {
        google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    },
};

export const viewport: Viewport = {
    themeColor: SEO_CONFIG.themeColor,
};

export default async function RootLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale?: string }>;
}) {
    const { locale } = await params;
    const reqHeaders = await headers();
    const cspNonce = reqHeaders.get('x-csp-nonce') ?? undefined;
    const lang = locale && ['pl', 'en', 'de'].includes(locale) ? locale : 'pl';

    const defaultFontVars = {
        '--font-heading': `${headingFont.style.fontFamily}, serif`,
        '--font-body': `${bodyFont.style.fontFamily}, sans-serif`,
        '--font-accent': `${accentFont.style.fontFamily}, serif`,
        '--font-heading-name': headingFont.style.fontFamily,
        '--font-body-name': bodyFont.style.fontFamily,
        '--font-accent-name': accentFont.style.fontFamily,
    } as Record<string, string>;

    return (
        <html lang={lang} data-scroll-behavior="smooth" suppressHydrationWarning>
            <head>
                <style dangerouslySetInnerHTML={{ __html: CRITICAL_ABOVE_FOLD_CSS }} />

                <script
                    nonce={cspNonce}
                    suppressHydrationWarning
                    dangerouslySetInnerHTML={{
                        // eslint-disable-next-line quotes
                        __html: `(function(){try{var ua=navigator.userAgent||'';var root=document.documentElement;var isFirefox=/Firefox/i.test(ua);var isWebkit=/Safari/i.test(ua)&&!/Chrome|Chromium|Edg|OPR|Brave|Vivaldi|SamsungBrowser/i.test(ua);var isBlink=/Chrome|Chromium|Edg|OPR|Brave|Vivaldi|SamsungBrowser/i.test(ua);var engine=isFirefox?'gecko':(isWebkit?'webkit':(isBlink?'blink':'unknown'));root.setAttribute('data-browser-engine',engine);if(engine==='gecko'){root.style.setProperty('--amc-glass-max-blur','8px');root.style.setProperty('--amc-glass-max-layers','1');root.style.setProperty('--amc-glass-pseudo-fallback','1')}else if(engine==='webkit'){root.style.setProperty('--amc-glass-max-blur','12px');root.style.setProperty('--amc-glass-max-layers','2');root.style.setProperty('--amc-glass-pseudo-fallback','1')}else if(engine==='blink'){root.style.setProperty('--amc-glass-max-blur','24px');root.style.setProperty('--amc-glass-max-layers','4');root.style.setProperty('--amc-glass-pseudo-fallback','0')}}catch(_){}})();`,
                    }}
                />

                {cspNonce ? <meta name="csp-nonce" content={cspNonce} /> : null}
                <meta
                    name="description"
                    content={
                        'Board-certified plastic surgery and aesthetic medicine at Art Medical Center AMC in Szczecin, Poland. Rhinoplasty, breast augmentation, facelift, and more.'
                    }
                />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="//fonts.googleapis.com" />
                <link rel="dns-prefetch" href="//fonts.gstatic.com" />
            </head>
            <body
                className={`
                    ${headingFont.variable} ${bodyFont.variable} ${accentFont.variable}
                `}
                style={defaultFontVars}
                data-font-heading="Poltawski Nowy"
                data-font-body="Lato"
                data-font-accent="Cormorant"
            >
                <ErrorBoundary>{children}</ErrorBoundary>
            </body>
        </html>
    );
}
