import { defineConfig, devices } from '@playwright/test';

const PLAYWRIGHT_PORT = process.env.PLAYWRIGHT_PORT || '3000';
const PLAYWRIGHT_BASE_URL =
    process.env.PLAYWRIGHT_BASE_URL || `http://localhost:${PLAYWRIGHT_PORT}`;

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
    testDir: './tests',
    /* Run tests in files in parallel */
    fullyParallel: true,
    /* Fail the build on CI if you accidentally left test.only in the source code. */
    forbidOnly: !!process.env.CI,
    /* Retry on CI only */
    retries: process.env.CI ? 2 : 0,
    /* Opt out of parallel tests on CI. */
    workers: process.env.CI ? 1 : undefined,
    /* Reporter to use. See https://playwright.dev/docs/test-reporters */
    reporter: 'html',
    /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
    use: {
        /* Base URL to use in actions like `await page.goto('/')`. */
        baseURL: PLAYWRIGHT_BASE_URL,

        /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
        trace: 'on-first-retry',
    },

    /* Configure projects for major browsers */
    projects: [
        {
            name: 'chrome-desktop',
            use: { ...devices['Desktop Chrome'] },
        },
        {
            name: 'edge-desktop',
            use: {
                ...devices['Desktop Chrome'],
                browserName: 'chromium',
                userAgent:
                    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36 Edg/122.0.0.0',
            },
        },
        {
            name: 'tablet-chrome',
            use: {
                ...devices['iPad Pro 11'],
                browserName: 'chromium',
            },
        },
        {
            name: 'android-flagship',
            use: {
                ...devices['Pixel 7'],
                browserName: 'chromium',
            },
        },
        {
            name: 'samsung-android',
            use: {
                ...devices['Galaxy S9+'],
                browserName: 'chromium',
                userAgent:
                    'Mozilla/5.0 (Linux; Android 13; SAMSUNG SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/120.0.0.0 Mobile Safari/537.36',
            },
        },

        {
            name: 'firefox-desktop',
            use: { ...devices['Desktop Firefox'] },
        },
        {
            name: 'firefox-mobile',
            use: {
                browserName: 'firefox',
                viewport: { width: 393, height: 852 },
                hasTouch: true,
                userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:124.0) Gecko/124.0 Firefox/124.0',
            },
        },

        {
            name: 'safari-desktop',
            use: { ...devices['Desktop Safari'] },
        },
        {
            name: 'iphone-safari',
            use: { ...devices['iPhone 14 Pro'] },
        },

        /* Test against mobile viewports. */
        // {
        //   name: 'Mobile Chrome',
        //   use: { ...devices['Pixel 5'] },
        // },
        // {
        //   name: 'Mobile Safari',
        //   use: { ...devices['iPhone 12'] },
        // },

        /* Test against branded browsers. */
        // {
        //   name: 'Microsoft Edge',
        //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
        // },
        // {
        //   name: 'Google Chrome',
        //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
        // },
    ],

    /* Run your local dev server before starting the tests */
    webServer: {
        command: `PORT=${PLAYWRIGHT_PORT} npm run dev`,
        url: PLAYWRIGHT_BASE_URL,
        reuseExistingServer: true,
    },
});
