import { chromium } from '@playwright/test';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1510, height: 768 } });

let visited = '';
for (const url of ['http://localhost:3000/en/nasze-centrum', 'http://localhost:3000/en/our-center', 'http://localhost:3000/pl/nasze-centrum']) {
  try {
    const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (res && res.ok()) {
      visited = url;
      break;
    }
  } catch {}
}

await page.waitForTimeout(1500);

const result = await page.evaluate(() => {
  const root = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const nodes = Array.from(document.querySelectorAll('h1,h2,h3,h4,p,span,div'));

  const heading = nodes.find((el) => /Safety\.?\s*Technology\.?\s*Comfort\.?/i.test((el.textContent || '').replace(/\s+/g, ' ')));
  const paragraph = nodes.find((el) => /Art Medical Center is a private medical center/i.test(el.textContent || ''));

  const safetyCardTitle = nodes.find((el) => /STRICT SANITARY RIGOR/i.test(el.textContent || ''));

  const getSummary = (el) =>
    el
      ? {
          text: (el.textContent || '').trim().slice(0, 100),
          fontFamily: getComputedStyle(el).fontFamily,
          fontWeight: getComputedStyle(el).fontWeight,
          className: el.className,
        }
      : null;

  return {
    path: location.pathname,
    cssVars: {
      heading: root.getPropertyValue('--font-heading').trim(),
      body: root.getPropertyValue('--font-body').trim(),
      accent: root.getPropertyValue('--font-accent').trim(),
    },
    bodyFontFamily: body.fontFamily,
    checks: {
      openSans: document.fonts.check('16px "Open Sans"'),
      playfair: document.fonts.check('16px "Playfair Display"'),
      cormorant: document.fonts.check('16px "Cormorant"'),
    },
    managedGoogleLinks: Array.from(
      document.querySelectorAll('link[data-font-settings-google="true"]')
    ).map((l) => ({ href: l.getAttribute('href') || '', disabled: l.disabled })),
    heading,
    headingComputed: getSummary(heading),
    paragraphComputed: getSummary(paragraph),
    safetyCardTitleComputed: getSummary(safetyCardTitle),
  };
});

console.log(JSON.stringify({ visited, result }, null, 2));
await browser.close();
