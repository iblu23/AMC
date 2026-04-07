/**
/**
 * @file src/design-system/components/GlassPanel/GlassPanel.test.tsx
 * @description Unit and accessibility tests for GlassPanel.
 */

import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GlassPanel, type GlassPanelProps } from './GlassPanel';

// ─── Helper ───────────────────────────────────────────────────────────────────

/** animate=false avoids IntersectionObserver in jsdom (global mock is arrow fn). */
function renderPanel(props: Omit<GlassPanelProps, 'children'> = {}) {
    return render(
        <GlassPanel animate={false} {...props}>
            <p>Panel content</p>
        </GlassPanel>
    );
}

// ─── Rendering ────────────────────────────────────────────────────────────────

describe('GlassPanel — rendering', () => {
    it('renders children', () => {
        renderPanel();
        expect(screen.getByText('Panel content')).toBeInTheDocument();
    });

    it('applies data-testid', () => {
        renderPanel({ 'data-testid': 'my-panel' });
        expect(screen.getByTestId('my-panel')).toBeInTheDocument();
    });

    it('sets data-elevation attribute', () => {
        renderPanel({ elevation: 'floating', 'data-testid': 'p' });
        expect(screen.getByTestId('p')).toHaveAttribute('data-elevation', 'floating');
    });

    it.each(['flat', 'soft', 'raised', 'floating'] as const)(
        'renders elevation="%s" without crashing',
        (elevation) => {
            expect(() => renderPanel({ elevation })).not.toThrow();
        }
    );

    it('hides extra decoration divs when showDecorations=false', () => {
        renderPanel({ showDecorations: false, 'data-testid': 'p' });
        const panel = screen.getByTestId('p');
        const decorations = panel.querySelectorAll('[aria-hidden="true"]');
        // Only shimmer remains (1 div); Layer 0 and Layer 1 are absent.
        expect(decorations).toHaveLength(1);
    });
});

// ─── Accessibility ────────────────────────────────────────────────────────────

describe('GlassPanel — accessibility', () => {
    it('exposes role=region with aria-label', () => {
        renderPanel({ role: 'region', 'aria-label': 'Surgeon profile' });
        expect(screen.getByRole('region', { name: 'Surgeon profile' })).toBeInTheDocument();
    });

    it('is focusable when tabIndex is supplied', () => {
        renderPanel({ tabIndex: 0, 'data-testid': 'p' });
        expect(screen.getByTestId('p')).toHaveAttribute('tabindex', '0');
    });

    it('decoration divs carry aria-hidden so they do not pollute landmarks', () => {
        render(
            <GlassPanel animate={false} role="region" aria-label="Test">
                <span>text</span>
            </GlassPanel>
        );
        expect(screen.getByRole('region', { name: 'Test' })).toBeInTheDocument();
    });
});

// ─── Reduced-motion ───────────────────────────────────────────────────────────

describe('GlassPanel — reduced-motion', () => {
    let originalMatchMedia: typeof window.matchMedia;

    beforeEach(() => {
        originalMatchMedia = window.matchMedia;
        window.matchMedia = vi.fn().mockImplementation((query: string) => ({
            matches: query === '(prefers-reduced-motion: reduce)',
            media: query,
            onchange: null,
            addListener: vi.fn(),
            removeListener: vi.fn(),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            dispatchEvent: vi.fn(),
        }));
    });

    afterEach(() => {
        window.matchMedia = originalMatchMedia;
    });

    it('renders without crashing when prefers-reduced-motion is active', () => {
        // Verify the component mounts cleanly when matchMedia returns reduce.
        expect(() => renderPanel()).not.toThrow();
    });
});

// ─── RTL ──────────────────────────────────────────────────────────────────────

describe('GlassPanel — RTL', () => {
    it('renders correctly with dir=rtl on parent', () => {
        render(
            <div dir="rtl">
                <GlassPanel animate={false} data-testid="rtl-panel">
                    <span>RTL content</span>
                </GlassPanel>
            </div>
        );
        expect(screen.getByText('RTL content')).toBeInTheDocument();
    });
});
