// Simple diagnostic for artmedicalcenter-vision.vercel.app
// Paste this directly in the console on both Chrome and Brave

console.clear();
console.log('=== AMC THEME DIAGNOSTIC ===\n');

// 1. Browser detection
const ua = navigator.userAgent;
const isChrome = /Chrome\/\d+/i.test(ua) && !/Brave/i.test(ua) && !/Edg\//i.test(ua);
const isBrave = !!navigator.brave;

console.log('📊 BROWSER:');
console.log('  Browser:', isChrome ? 'Chrome' : isBrave ? 'Brave' : 'Other');
console.log('  User Agent:', ua);

// 2. Check CSS variables
const root = document.documentElement;
const colors = {
    primary: getComputedStyle(root).getPropertyValue('--primary').trim(),
    secondary: getComputedStyle(root).getPropertyValue('--secondary').trim(),
    background: getComputedStyle(root).getPropertyValue('--background').trim(),
    foreground: getComputedStyle(root).getPropertyValue('--foreground').trim(),
};

console.log('\n🎨 CSS VARIABLES:');
Object.entries(colors).forEach(([name, value]) => {
    console.log(`  ${name}:`, value || 'NOT SET');
});

// 3. Check actual colors
const bodyStyle = getComputedStyle(document.body);
console.log('\n🎨 BODY STYLES:');
console.log('  Background:', bodyStyle.backgroundColor);
console.log('  Color:', bodyStyle.color);
console.log('  Font:', bodyStyle.fontFamily);

// 4. Check localStorage
const themeData = localStorage.getItem('amc-theme');
console.log('\n💾 LOCAL STORAGE:');
console.log('  Has theme:', !!themeData);
if (themeData) {
    try {
        const parsed = JSON.parse(themeData);
        console.log('  Theme ID:', parsed.id);
        console.log('  Theme Name:', parsed.name);
        console.log('  Primary:', parsed.colors?.primary);
        console.log('  Background:', parsed.colors?.background);
    } catch (e) {
        console.log('  Error parsing theme:', e.message);
    }
}

// 5. Check fonts
const fontLink = document.getElementById('google-fonts');
console.log('\n🔤 FONTS:');
console.log('  Google Fonts loaded:', !!fontLink);
console.log('  Font body variable:', getComputedStyle(root).getPropertyValue('--font-body').trim());

// 6. Quick visual check
console.log('\n👁️  VISUAL CHECK:');
console.log('  If you see BEIGE background → Theme is correct');
console.log('  If you see PURPLE background → Theme issue detected');

// 7. Copy to clipboard
const results = {
    browser: isChrome ? 'Chrome' : isBrave ? 'Brave' : 'Other',
    colors,
    bodyBackground: bodyStyle.backgroundColor,
    hasTheme: !!themeData,
    hasGoogleFonts: !!fontLink,
};

navigator.clipboard.writeText(JSON.stringify(results, null, 2));
console.log('\n✅ Results copied to clipboard!');
