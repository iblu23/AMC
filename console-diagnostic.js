// Inject this script into your actual AMC website console
// Open Chrome/Brave, go to your AMC site, open DevTools (F12), and paste this in the console

(async function () {
    console.log('=== AMC THEME DIAGNOSTIC ===');

    // 1. Browser info
    const ua = navigator.userAgent;
    const isChrome = /Chrome\/\d+/i.test(ua) && !/Brave/i.test(ua) && !/Edg\//i.test(ua);
    let braveStatus = 'Not detected';
    if (navigator.brave) {
        try {
            braveStatus = (await navigator.brave.isBrave()) ? 'Detected' : 'Not Brave';
        } catch (e) {
            braveStatus = 'Error checking';
        }
    }

    console.log('\n📊 BROWSER INFO:');
    console.log('Browser:', isChrome ? 'Chrome' : braveStatus === 'Detected' ? 'Brave' : 'Other');
    console.log('Brave Status:', braveStatus);
    console.log('User Agent:', ua);

    // 2. Check CSS variables
    const root = document.documentElement;
    const colors = {
        primary: getComputedStyle(root).getPropertyValue('--primary').trim(),
        secondary: getComputedStyle(root).getPropertyValue('--secondary').trim(),
        background: getComputedStyle(root).getPropertyValue('--background').trim(),
        foreground: getComputedStyle(root).getPropertyValue('--foreground').trim(),
        warm: getComputedStyle(root).getPropertyValue('--warm').trim(),
        accent: getComputedStyle(root).getPropertyValue('--accent').trim(),
    };

    console.log('\n🎨 CSS VARIABLES:');
    Object.entries(colors).forEach(([name, value]) => {
        console.log(`${name}:`, value || 'NOT SET');
    });

    // 3. Check computed body styles
    const bodyStyle = getComputedStyle(document.body);
    console.log('\n🎨 BODY STYLES:');
    console.log('Background:', bodyStyle.backgroundColor);
    console.log('Color:', bodyStyle.color);
    console.log('Font Family:', bodyStyle.fontFamily);

    // 4. Check localStorage
    const themeKey = 'amc-theme';
    const storedTheme = localStorage.getItem(themeKey);
    console.log('\n💾 LOCAL STORAGE:');
    console.log('Has theme:', !!storedTheme);
    if (storedTheme) {
        try {
            const parsed = JSON.parse(storedTheme);
            console.log('Theme ID:', parsed.id);
            console.log('Theme Name:', parsed.name);
            console.log('Primary Color:', parsed.colors?.primary);
            console.log('Background Color:', parsed.colors?.background);
        } catch (e) {
            console.log('Theme data corrupted:', e);
        }
    }

    // 5. Check fonts
    const fontLink = document.getElementById('google-fonts');
    console.log('\n🔤 FONTS:');
    console.log('Google Fonts loaded:', !!fontLink);
    if (fontLink) console.log('URL:', fontLink.href);
    console.log(
        'Font body variable:',
        getComputedStyle(root).getPropertyValue('--font-body').trim()
    );
    console.log(
        'Font heading variable:',
        getComputedStyle(root).getPropertyValue('--font-heading').trim()
    );

    // 6. Check API
    try {
        const response = await fetch('/api/settings/theme-presets/active');
        const data = await response.json();
        console.log('\n🌐 API STATUS:');
        console.log('Response status:', response.status);
        console.log('Active preset:', data);
    } catch (e) {
        console.log('\n🌐 API ERROR:', e.message);
    }

    // 7. Check if theme context is loaded
    const themeElements = document.querySelectorAll(
        '[data-theme], [class*="theme"], [style*="--primary"]'
    );
    console.log('\n🔍 THEME ELEMENTS:');
    console.log('Elements with theme:', themeElements.length);

    // 8. Export results
    const diagnosticData = {
        browser: { isChrome, braveStatus, ua },
        colors,
        bodyStyles: {
            background: bodyStyle.backgroundColor,
            color: bodyStyle.color,
            fontFamily: bodyStyle.fontFamily,
        },
        hasTheme: !!storedTheme,
        hasGoogleFonts: !!fontLink,
        themeElements: themeElements.length,
    };

    console.log('\n📋 SUMMARY:');
    console.log(JSON.stringify(diagnosticData, null, 2));

    // Copy to clipboard
    await navigator.clipboard.writeText(JSON.stringify(diagnosticData, null, 2));
    console.log('\n✅ Results copied to clipboard!');
})();
