// Extended diagnostic - run in both browsers after the reset
console.clear();
console.log('=== EXTENDED AMC THEME DIAGNOSTIC ===\n');

// 1. Browser info
const ua = navigator.userAgent;
const isChrome = /Chrome\/\d+/i.test(ua) && !/Brave/i.test(ua) && !/Edg\//i.test(ua);
const isBrave = !!navigator.brave;

console.log('📊 BROWSER INFO:');
console.log('  Browser:', isChrome ? 'Chrome' : isBrave ? 'Brave' : 'Other');
console.log('  Platform:', navigator.platform);

// 2. Check if theme is loading
const themeElements = document.querySelectorAll('[class*="theme"], [style*="--primary"]');
console.log('\n🔍 THEME ELEMENTS FOUND:', themeElements.length);

// 3. Check CSS custom properties more thoroughly
const root = document.documentElement;
const computedStyle = getComputedStyle(root);

const allVars = [
    '--primary',
    '--secondary',
    '--background',
    '--foreground',
    '--warm',
    '--accent',
    '--font-body',
    '--font-heading',
];

console.log('\n🎨 CSS CUSTOM PROPERTIES:');
allVars.forEach((varName) => {
    const value = computedStyle.getPropertyValue(varName).trim();
    console.log(`  ${varName}:`, value || 'NOT SET');
});

// 4. Check actual rendered colors
const bodyStyle = getComputedStyle(document.body);
console.log('\n🎨 RENDERED COLORS:');
console.log('  Body background:', bodyStyle.backgroundColor);
console.log('  Body color:', bodyStyle.color);
console.log('  Body font:', bodyStyle.fontFamily);

// 5. Check for style tags
const styleTags = document.querySelectorAll('style');
let themeStyleFound = false;
styleTags.forEach((tag) => {
    if (tag.textContent.includes('--primary') || tag.textContent.includes('hsl(var(')) {
        themeStyleFound = true;
        console.log('\n📝 THEME STYLE TAG FOUND');
    }
});

// 6. Check for theme context
const reactRoot = document.getElementById('root');
if (reactRoot) {
    const hasThemeClass = reactRoot.querySelector('[data-theme], [class*="theme"]');
    console.log('\n⚛️  REACT ROOT:');
    console.log('  Has theme attributes:', !!hasThemeClass);
}

// 7. Check network requests (if possible)
console.log('\n🌐 QUICK API CHECK:');
fetch('/api/settings/theme-presets/active', {
    headers: { 'Cache-Control': 'no-cache' },
})
    .then((r) => r.json())
    .then((data) => {
        console.log('  API Response:', data);
        console.log('  Success:', data.success);
        console.log('  Preset ID:', data.data?.preset_id);
        console.log('  Preset Name:', data.data?.name);
    })
    .catch((e) => console.log('  API Error:', e.message));

// 8. Visual confirmation
console.log('\n👁️  VISUAL CHECK:');
console.log('  Background should be BEIGE (light warm color)');
console.log('  If you see PURPLE, there is still a theme issue');

// 9. Check for Chrome extensions interference
if (isChrome) {
    console.log('\n🧩 CHROME EXTENSIONS CHECK:');
    console.log('  If colors are wrong, check for:');
    console.log('  - Dark Reader');
    console.log('  - Any theme-modifying extensions');
    console.log('  - Go to chrome://extensions/ to disable');
}

// Export for comparison
const diagnostic = {
    browser: isChrome ? 'Chrome' : isBrave ? 'Brave' : 'Other',
    cssVars: {},
    bodyBackground: bodyStyle.backgroundColor,
    bodyFont: bodyStyle.fontFamily,
    themeElements: themeElements.length,
    themeStyleFound,
};

allVars.forEach((varName) => {
    diagnostic.cssVars[varName] = computedStyle.getPropertyValue(varName).trim();
});

navigator.clipboard.writeText(JSON.stringify(diagnostic, null, 2));
console.log('\n✅ Results copied to clipboard!');
