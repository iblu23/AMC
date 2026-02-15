const { webkit } = require('playwright');

(async () => {
  console.log('🧪 Testing Safari (WebKit) theme compatibility...');
  
  const browser = await webkit.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // Start dev server if not running
    console.log('📡 Starting dev server...');
    const { spawn } = require('child_process');
    const devServer = spawn('npm', ['run', 'dev'], { 
      stdio: 'pipe',
      detached: true 
    });
    
    // Wait for dev server to start
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    console.log('🌐 Loading site in Safari (WebKit)...');
    await page.goto('http://localhost:5173');
    
    // Wait for page to load
    await page.waitForLoadState('networkidle');
    
    // Check CSS variables
    const primaryColor = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return style.getPropertyValue('--primary');
    });
    
    const backgroundColor = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return style.getPropertyValue('--background');
    });
    
    const primaryRgb = await page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return style.getPropertyValue('--primary-rgb');
    });
    
    console.log('🎨 Safari CSS Variables:');
    console.log(`   --primary: ${primaryColor}`);
    console.log(`   --background: ${backgroundColor}`);
    console.log(`   --primary-rgb: ${primaryRgb}`);
    
    // Check if purple theme is applied
    const isPurpleBackground = backgroundColor.includes('280');
    const isPurplePrimary = primaryColor.includes('280');
    const hasRgbFallback = primaryRgb.includes(',');
    
    console.log('✅ Safari Theme Check:');
    console.log(`   Purple background: ${isPurpleBackground ? '✅' : '❌'}`);
    console.log(`   Purple primary: ${isPurplePrimary ? '✅' : '❌'}`);
    console.log(`   RGB fallback available: ${hasRgbFallback ? '✅' : '❌'}`);
    
    // Take a screenshot for visual verification
    await page.screenshot({ path: 'safari-theme-test.png', fullPage: true });
    console.log('📸 Screenshot saved: safari-theme-test.png');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await browser.close();
    process.exit(0);
  }
})();
