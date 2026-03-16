/**
 * Admin-only font declarations.
 *
 * These fonts are used exclusively by the admin font picker feature.
 * They are NOT loaded on marketing pages to keep the critical CSS bundle small.
 * Import this module only in admin layouts/components.
 */
import { Josefin_Sans, Raleway, Mulish, Work_Sans, Prata, Allura } from 'next/font/google';

export const prataFont = Prata({
    subsets: ['latin'],
    weight: ['400'],
    display: 'swap',
    preload: false,
    variable: '--font-prata',
});

export const ralewayFont = Raleway({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-raleway',
});

export const mulishFont = Mulish({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-mulish',
});

export const josefinFont = Josefin_Sans({
    subsets: ['latin'],
    weight: ['300', '400', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-josefin-sans',
});

export const workSansFont = Work_Sans({
    subsets: ['latin'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'swap',
    preload: false,
    variable: '--font-work-sans',
});

export const alluraFont = Allura({
    subsets: ['latin'],
    weight: ['400'],
    display: 'swap',
    preload: false,
    variable: '--font-allura',
});

/** CSS variable class string for all admin fonts */
export const adminFontClasses = [
    prataFont.variable,
    ralewayFont.variable,
    mulishFont.variable,
    josefinFont.variable,
    workSansFont.variable,
    alluraFont.variable,
].join(' ');

/** CSS custom property overrides for admin font name lookups */
export const adminFontVars: Record<string, string> = {
    '--font-prata-name': prataFont.style.fontFamily,
    '--font-raleway-name': ralewayFont.style.fontFamily,
    '--font-mulish-name': mulishFont.style.fontFamily,
    '--font-josefin-name': josefinFont.style.fontFamily,
    '--font-work-sans-name': workSansFont.style.fontFamily,
    '--font-allura-name': alluraFont.style.fontFamily,
};
