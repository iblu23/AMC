import 'server-only';
import {
    Cormorant,
    Poltawski_Nowy,
    Lato,
    IBM_Plex_Mono,
    JetBrains_Mono,
    Josefin_Sans,
    Montserrat,
} from 'next/font/google';

export const headingFont = Poltawski_Nowy({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    preload: true,
    variable: '--font-poltawski-nowy',
    fallback: ['serif', 'Times New Roman', 'Georgia'],
    adjustFontFallback: true,
});

export const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['100', '300', '400', '700', '900'],
    display: 'swap',
    preload: true,
    variable: '--font-lato',
    fallback: ['sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont'],
    adjustFontFallback: true,
});

export const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'optional',
    preload: false,
    variable: '--font-cormorant',
});

export const procedureDisplayFont = JetBrains_Mono({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700', '800'],
    display: 'optional',
    preload: false,
    variable: '--font-jetbrains-mono',
});

export const pricingMonoFont = IBM_Plex_Mono({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '700'],
    display: 'optional',
    preload: false,
    variable: '--font-ibm-plex-mono',
});

export const josefinSansFont = Josefin_Sans({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-josefin-sans',
});

export const montserratFont = Montserrat({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'optional',
    preload: false,
    variable: '--font-montserrat',
});
