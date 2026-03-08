import { describe, expect, it } from 'vitest';

import { isReloadShortcut, shouldShowOverlayForAnchorNavigation } from '../navigationOverlay';

const CURRENT_LOCATION = {
    origin: 'https://artmedicalcenter.com',
    pathname: '/pl/zabiegi',
    search: '?tab=face',
    hash: '',
};

describe('navigationOverlay helpers', () => {
    it('shows the overlay only for cross-document anchor targets', () => {
        expect(
            shouldShowOverlayForAnchorNavigation(
                {
                    href: 'https://external.example.com/consultation',
                    target: '_self',
                },
                CURRENT_LOCATION
            )
        ).toBe(true);
    });

    it('keeps the overlay hidden for same-origin SPA-style links', () => {
        expect(
            shouldShowOverlayForAnchorNavigation(
                {
                    href: 'https://artmedicalcenter.com/pl/kontakt',
                    target: '_self',
                },
                CURRENT_LOCATION
            )
        ).toBe(false);
    });

    it('ignores hash links, downloads, and non-document protocols', () => {
        expect(
            shouldShowOverlayForAnchorNavigation(
                {
                    href: '#faq',
                    target: '_self',
                },
                CURRENT_LOCATION
            )
        ).toBe(false);

        expect(
            shouldShowOverlayForAnchorNavigation(
                {
                    href: 'mailto:info@artmedicalcenter.com',
                    target: '_self',
                },
                CURRENT_LOCATION
            )
        ).toBe(false);

        expect(
            shouldShowOverlayForAnchorNavigation(
                {
                    href: 'https://external.example.com/file.pdf',
                    target: '_self',
                    hasDownloadAttribute: true,
                },
                CURRENT_LOCATION
            )
        ).toBe(false);
    });

    it('detects standard reload shortcuts without matching unrelated combinations', () => {
        expect(isReloadShortcut({ key: 'F5' })).toBe(true);
        expect(isReloadShortcut({ key: 'r', ctrlKey: true })).toBe(true);
        expect(isReloadShortcut({ key: 'R', metaKey: true })).toBe(true);
        expect(isReloadShortcut({ key: 'r', ctrlKey: true, shiftKey: true })).toBe(false);
        expect(isReloadShortcut({ key: 'k', ctrlKey: true })).toBe(false);
    });
});
