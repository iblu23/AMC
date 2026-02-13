// DEPRECATED: Theme Enforcer has been disabled.
//
// This file previously contained a MutationObserver that forcibly re-injected
// hardcoded Royal Wellness (beige) colors whenever it detected the --background
// CSS variable didn't contain hue "38". This caused a race condition with
// ThemeConfigContext's dynamic CSS injection:
//
//   1. ThemeConfigContext.useLayoutEffect injects the correct theme (e.g. purple)
//   2. MutationObserver fires, sees --background isn't "38", overwrites with beige
//   3. Brave/Firefox sometimes won the race; Chrome/Safari consistently lost
//
// The fix: ThemeConfigContext already handles all CSS variable injection via
// useLayoutEffect (synchronous before paint). The :root defaults in index.css
// provide the initial fallback. No enforcer needed.
//
// If you need to force a specific theme for debugging, use the admin dashboard
// or localStorage key 'amc-theme-config'.
