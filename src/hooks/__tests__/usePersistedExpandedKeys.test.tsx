import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
    normalizePersistedExpandedKeys,
    usePersistedExpandedKeys,
} from '../usePersistedExpandedKeys';

describe('usePersistedExpandedKeys', () => {
    beforeEach(() => {
        window.sessionStorage.clear();
    });

    afterEach(() => {
        window.sessionStorage.clear();
    });

    it('preserves user toggles across rerenders with the same allowed keys', async () => {
        window.sessionStorage.setItem('price-list-subsections', JSON.stringify([]));

        const { result, rerender } = renderHook(
            ({ allowedKeys }) => usePersistedExpandedKeys('price-list-subsections', allowedKeys),
            {
                initialProps: {
                    allowedKeys: ['face', 'consultations'],
                },
            }
        );

        await waitFor(() => {
            expect(result.current[0]).toEqual([]);
        });

        act(() => {
            result.current[1](['face']);
        });

        rerender({ allowedKeys: ['face', 'consultations'] });

        await waitFor(() => {
            expect(result.current[0]).toEqual(['face']);
        });

        await waitFor(() => {
            expect(window.sessionStorage.getItem('price-list-subsections')).toBe(
                JSON.stringify(['face'])
            );
        });
    });

    it('falls back to all current keys when stored keys are stale', async () => {
        window.sessionStorage.setItem('price-list-subsections', JSON.stringify(['legacy-key']));

        const { result } = renderHook(() =>
            usePersistedExpandedKeys('price-list-subsections', ['body', 'face'])
        );

        await waitFor(() => {
            expect(result.current[0]).toEqual(['body', 'face']);
        });
    });

    it('keeps an intentional collapse-all state when the stored value is empty', () => {
        expect(normalizePersistedExpandedKeys([], ['body', 'face'])).toEqual([]);
    });

    it('supports collapsed-by-default behavior when requested', async () => {
        const { result } = renderHook(() =>
            usePersistedExpandedKeys('price-list-subsections', ['body', 'face'], {
                defaultExpanded: 'none',
            })
        );

        await waitFor(() => {
            expect(result.current[0]).toEqual([]);
        });
    });
});
