#!/usr/bin/env node

/**
 * Generates a stable segmentation matrix for Vercel Analytics dashboard views.
 *
 * Event expected in Analytics:
 *   amc_perf_segment
 * Dimensions:
 *   browserEngine, browserName, deviceSegment, routeSegment, route
 */

const ROUTE_SEGMENTS = ['home', 'booking', 'services', 'contact', 'other'];
const DEVICE_SEGMENTS = ['iphone', 'tablet', 'android-flagship', 'android-mid', 'desktop'];
const BROWSER_ENGINES = ['blink', 'webkit', 'gecko', 'unknown'];

function matrixRows() {
    const rows = [];
    for (const routeSegment of ROUTE_SEGMENTS) {
        for (const deviceSegment of DEVICE_SEGMENTS) {
            for (const browserEngine of BROWSER_ENGINES) {
                rows.push({
                    routeSegment,
                    deviceSegment,
                    browserEngine,
                    event: 'amc_perf_segment',
                });
                rows.push({
                    routeSegment,
                    deviceSegment,
                    browserEngine,
                    event: 'amc_luxury_rum',
                    metrics: ['fps', 'scrollFps', 'luxuryScore', 'thermalDownshift'],
                });
            }
        }
    }
    return rows;
}

function print() {
    const rows = matrixRows();

    console.log('AMC Vercel Analytics Segmentation Matrix');
    console.log('========================================');
    console.log('Event: amc_perf_segment');
    console.log('Dimensions: browserEngine x deviceSegment x routeSegment');
    console.log(`Combinations: ${rows.length}`);
    console.log('');
    console.log(JSON.stringify(rows, null, 2));
}

print();
