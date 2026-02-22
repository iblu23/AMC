import { Cormorant, Open_Sans, Playfair_Display } from 'next/font/google';

export const headingFont = Playfair_Display({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-playfair-display',
});

export const bodyFont = Open_Sans({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-open-sans',
});

export const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    variable: '--font-cormorant',
});
