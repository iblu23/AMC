/* global document, window, getComputedStyle */
const { chromium } = require('playwright');

const PROD_URL = process.argv[2] || 'https://artmedicalcenter-lj1krxb3a-artmedicalcenter.vercel.app';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

  const errors = [];
  page.on('pageerror', err => errors.push(err.message.substring(0, 200)));

  console.log('Loading:', PROD_URL + '/pl');
  await page.goto(PROD_URL + '/pl', { waitUntil: 'networkidle', timeout: 60000 });

  // Slowly scroll to trigger lazy-loaded components
  await page.evaluate(async () => {
    const delay = ms => new Promise(r => setTimeout(r, ms));
    for (let y = 0; y < document.body.scrollHeight; y += 300) {
      window.scrollTo(0, y);
      await delay(150);
    }
    window.scrollTo(0, document.body.scrollHeight);
  });
  await page.waitForTimeout(4000);

  // Inspect the HeartbeatSeparator
  const info = await page.evaluate(() => {
    const r = [];
    r.push('Body color: ' + getComputedStyle(document.body).color);

    // Find EKG SVG
    const ekgSvgs = document.querySelectorAll('svg[viewBox="0 0 1200 40"]');
    r.push('EKG SVGs found: ' + ekgSvgs.length);

    // Find all pattern paths
    const pats = document.querySelectorAll('pattern path');
    r.push('Pattern paths: ' + pats.length);
    pats.forEach((p, i) => {
      r.push('  pat ' + i + ': stroke="' + p.getAttribute('stroke') + '"');
    });

    // Check aria-hidden divs (separator placeholder)
    const hidden = document.querySelectorAll('div[aria-hidden="true"]');
    r.push('aria-hidden divs: ' + hidden.length);
    hidden.forEach((d, i) => {
      const svg = d.querySelector('svg');
      const cls = (d.className || '').substring(0, 120);
      const kids = d.children.length;
      r.push('  div ' + i + ': class="' + cls + '" hasSVG=' + !!svg + ' children=' + kids);
      if (svg) {
        r.push('    SVG viewBox=' + svg.getAttribute('viewBox'));
      }
    });

    // Check all SVGs
    const allSvgs = document.querySelectorAll('svg');
    r.push('Total SVGs: ' + allSvgs.length);
    allSvgs.forEach((svg, i) => {
      const vb = svg.getAttribute('viewBox');
      if (vb) r.push('  svg ' + i + ': viewBox="' + vb + '"');
    });

    return r;
  });

  info.forEach(l => console.log(l));
  if (errors.length) {
    console.log('\nPage errors (' + errors.length + '):');
    errors.forEach(e => console.log('  ' + e));
  }

  // Screenshot the footer area
  await page.screenshot({ path: '/tmp/heartbeat-prod.png', fullPage: false });
  console.log('\nViewport screenshot: /tmp/heartbeat-prod.png');

  // Full page screenshot
  await page.screenshot({ path: '/tmp/heartbeat-prod-full.png', fullPage: true });
  console.log('Full page screenshot: /tmp/heartbeat-prod-full.png');

  await browser.close();
})();
