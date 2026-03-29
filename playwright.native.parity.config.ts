import { defineConfig, devices } from '@playwright/test';

const PLAYWRIGHT_BASE_URL = process.env.PLAYWRIGHT_BASE_URL;

if (!PLAYWRIGHT_BASE_URL) {
    throw new Error('PLAYWRIGHT_BASE_URL is required for native parity runs.');
}

const samsungWsEndpoint = process.env.PLAYWRIGHT_SAMSUNG_WS_ENDPOINT;

export default defineConfig({
    testDir: './tests',
    fullyParallel: false,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    workers: 1,
    reporter: 'html',
    use: {
        baseURL: PLAYWRIGHT_BASE_URL,
        trace: 'on-first-retry',
    },
    projects: [
        {
            name: 'msedge-native',
            use: {
                ...devices['Desktop Edge'],
                channel: 'msedge',
            },
        },
        {
            name: 'samsung-real-device',
            use: {
                ...devices['Galaxy S9+'],
                connectOptions: {
                    wsEndpoint:
                        samsungWsEndpoint ??
                        'ws://invalid-endpoint:0?error=PLAYWRIGHT_SAMSUNG_WS_ENDPOINT_MISSING',
                },
            },
        },
    ],
});
