import 'server-only';
import { Cormorant, Poltawski_Nowy, Lato, IBM_Plex_Mono, JetBrains_Mono } from 'next/font/google';

export const headingFont = Poltawski_Nowy({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-poltawski-nowy',
});

export const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['100', '300', '400', '700', '900'],
    display: 'swap',
    preload: false,
    variable: '--font-lato',
});

export const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-cormorant',
});

export const procedureDisplayFont = JetBrains_Mono({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700', '800'],
    display: 'swap',
    preload: false,
    variable: '--font-jetbrains-mono',
});

export const pricingMonoFont = IBM_Plex_Mono({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-ibm-plex-mono',
});
