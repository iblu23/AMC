// Browser Theme Diagnostic Script
// Run this in the console on both Chrome and Brave to compare

console.log('=== THEME DIAGNOSTICS ===');

// 1. Check browser detection
const ua = navigator.userAgent;
console.log('User Agent:', ua);
console.log('Is Chrome?', /Chrome\/\d+/i.test(ua) && !/Brave/i.test(ua) && !/Edg\//i.test(ua));
console.log('Is Brave?', !!navigator.brave);

// 2. Check localStorage theme data
const themeKey = 'amc-theme';
const storedTheme = localStorage.getItem(themeKey);
console.log('\n=== LOCAL STORAGE ===');
console.log('Stored theme:', storedTheme ? JSON.parse(storedTheme) : 'None');

// 3. Check CSS variables
const root = document.documentElement;
const cssVars = {
    '--primary': getComputedStyle(root).getPropertyValue('--primary'),
    '--secondary': getComputedStyle(root).getPropertyValue('--secondary'),
    '--background': getComputedStyle(root).getPropertyValue('--background'),
    '--foreground': getComputedStyle(root).getPropertyValue('--foreground'),
    '--warm': getComputedStyle(root).getPropertyValue('--warm'),
};
console.log('\n=== CSS VARIABLES ===');
Object.entries(cssVars).forEach(([varName, value]) => {
    console.log(`${varName}:`, value.trim());
});

// 4. Check computed colors on body
const bodyStyle = getComputedStyle(document.body);
console.log('\n=== COMPUTED BODY STYLES ===');
console.log('Background:', bodyStyle.backgroundColor);
console.log('Color:', bodyStyle.color);
console.log('Font Family:', bodyStyle.fontFamily);

// 5. Check font loading
const fontLink = document.getElementById('google-fonts');
console.log('\n=== FONT LOADING ===');
console.log('Google Fonts link:', fontLink ? fontLink.href : 'Not found');
console.log('Font CSS:', getComputedStyle(root).getPropertyValue('--font-body'));

// 6. Test API request (async)
fetch('/api/settings/theme-presets/active')
    .then((r) => r.json())
    .then((data) => {
        console.log('\n=== API RESPONSE ===');
        console.log('Active preset:', data);
    })
    .catch((e) => console.log('API Error:', e));

// 7. Check for Brave Shields
if (navigator.brave) {
    navigator.brave.isBrave().then((isBrave) => {
        console.log('\n=== BRAVE SHIELDS ===');
        console.log('Brave detected:', isBrave);
    });
}
