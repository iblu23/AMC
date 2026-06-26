import { expect, test } from '@playwright/test';

type HitTarget = {
    label: string;
    point: { x: number; y: number };
    chain: ElementSummary[];
    stack: ElementSummary[];
};

type ElementSummary = {
        tag: string;
        id: string;
        className: string;
        dataBp: string | null;
        dataScrollNarrative: string | null;
        role: string | null;
        pointerEvents: string;
        zIndex: string;
        transform: string;
        text: string;
};

async function describeHitTarget(
    page: import('@playwright/test').Page,
    label: string,
    selector: string
): Promise<HitTarget> {
    const locator = page.locator(selector).first();
    await expect(locator).toBeVisible();
    const box = await locator.boundingBox();
    if (!box) throw new Error(`No bounding box for ${label}`);

    const point = {
        x: Math.round(box.x + box.width / 2),
        y: Math.round(box.y + box.height / 2),
    };

    const { chain, stack } = await page.evaluate(({ x, y }) => {
        const summarize = (node: Element) => {
            const style = window.getComputedStyle(node);
            return {
                tag: node.tagName.toLowerCase(),
                id: node.id,
                className:
                    typeof (node as HTMLElement).className === 'string'
                        ? (node as HTMLElement).className
                        : '',
                dataBp: node.getAttribute('data-bp'),
                dataScrollNarrative: node.getAttribute('data-scroll-narrative'),
                role: node.getAttribute('role'),
                pointerEvents: style.pointerEvents,
                zIndex: style.zIndex,
                transform: style.transform,
                text: (node.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 80),
            };
        };
        const start = document.elementFromPoint(x, y);
        const nodes: Element[] = [];
        let current: Element | null = start;
        while (current && nodes.length < 8) {
            nodes.push(current);
            current = current.parentElement;
        }

        return {
            chain: nodes.map(summarize),
            stack: document.elementsFromPoint(x, y).slice(0, 12).map(summarize),
        };
    }, point);

    return { label, point, chain, stack };
}

test('debug featured procedures carousel click hit testing', async ({ page }) => {
    page.on('console', (message) => {
        if (message.type() === 'error') {
            console.log(JSON.stringify({ browserConsoleError: message.text() }, null, 2));
        }
    });
    page.on('pageerror', (error) => {
        console.log(JSON.stringify({ browserPageError: error.message }, null, 2));
    });

    await page.goto('/pl', { waitUntil: 'domcontentloaded' });
    await page
        .getByRole('button', { name: /zaakceptuj wszystkie/i })
        .click({ timeout: 5_000 })
        .catch(() => undefined);

    const section = page.locator('[data-bp="featured-procedures"]').first();
    await expect(section).toBeVisible();
    await section.scrollIntoViewIfNeeded();

    const firstCard = page.locator('[data-carousel-card]').first();
    await expect(firstCard).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.featured-procedures-track')).toBeVisible();

    const hitTargets = [
        await describeHitTarget(page, 'first card wrapper', '[data-carousel-card]'),
        await describeHitTarget(page, 'first card article body', '[data-carousel-card] article'),
    ];

    await page.locator('[data-bp="featured-procedure-cta"]').first().scrollIntoViewIfNeeded();
    hitTargets.push(
        await describeHitTarget(page, 'first card CTA', '[data-bp="featured-procedure-cta"]')
    );

    await section.scrollIntoViewIfNeeded();
    hitTargets.push(
        await describeHitTarget(
            page,
            'next carousel button',
            '[data-bp="featured-procedures"] button[aria-controls] >> nth=1'
        )
    );

    console.log(JSON.stringify({ hitTargets }, null, 2));

    await firstCard.locator('article').click({ trial: true });
    await page.evaluate(() => {
        (window as Window & { __amcDebugArticleClicked?: boolean }).__amcDebugArticleClicked = false;
        document.querySelector('[data-carousel-card] article')?.addEventListener(
            'click',
            () => {
                (window as Window & { __amcDebugArticleClicked?: boolean }).__amcDebugArticleClicked =
                    true;
            },
            { once: true }
        );
    });
    await firstCard.locator('article').click();
    const nativeArticleClickFired = await page.evaluate(
        () => (window as Window & { __amcDebugArticleClicked?: boolean }).__amcDebugArticleClicked
    );
    const modalVisible = await page
        .locator('.amc-modal-overlay')
        .waitFor({ state: 'visible', timeout: 5_000 })
        .then(() => true)
        .catch(() => false);
    console.log(
        JSON.stringify({ nativeArticleClickFired, modalVisibleAfterArticleClick: modalVisible }, null, 2)
    );
    await page.keyboard.press('Escape');
    await expect(page.locator('.amc-modal-overlay')).toBeHidden({ timeout: 5_000 }).catch(() => undefined);

    const urlBeforeCta = page.url();
    await page.locator('[data-bp="featured-procedure-cta"]').first().click({ trial: true });
    await page.locator('[data-bp="featured-procedure-cta"]').first().click();
    await page.waitForLoadState('domcontentloaded');
    console.log(JSON.stringify({ urlBeforeCta, urlAfterCta: page.url() }, null, 2));
});
