/**
 * @file src/design-system/tokens/themes/index.ts
 * @description Typed theme bundles for Step 3 (light, dark, high-contrast).
 */

import type { ThemeBundle, ThemeBundleName } from '../types';

import lightThemeTokens from './lightTheme.tokens.json';
import darkThemeTokens from './darkTheme.tokens.json';
import highContrastThemeTokens from './highContrastTheme.tokens.json';

export const lightTheme = lightThemeTokens as ThemeBundle;
export const darkTheme = darkThemeTokens as ThemeBundle;
export const highContrastTheme = highContrastThemeTokens as ThemeBundle;

export const themeBundles: Record<ThemeBundleName, ThemeBundle> = {
    light: lightTheme,
    dark: darkTheme,
    'high-contrast': highContrastTheme,
};

export function getThemeBundle(theme: ThemeBundleName): ThemeBundle {
    return themeBundles[theme];
}
