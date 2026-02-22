import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useTranslation, useTranslations } from '../i18n-compat';

const { mockedUseLocaleContext } = vi.hoisted(() => ({
    mockedUseLocaleContext: vi.fn(),
}));

vi.mock('../../contexts/LocaleContext', () => ({
    useLocaleContext: mockedUseLocaleContext,
}));

describe('i18n compatibility bridge', () => {
    const changeLanguage = vi.fn(async () => Promise.resolve());

    beforeEach(() => {
        changeLanguage.mockClear();
        mockedUseLocaleContext.mockReturnValue({
            locale: 'pl',
            t: (key: string, options?: string | Record<string, unknown>) => {
                if (key === 'known.key') {
                    return 'translated';
                }
                if (typeof options === 'string') {
                    return options;
                }
                if (
                    options &&
                    typeof options === 'object' &&
                    typeof options.defaultValue === 'string'
                ) {
                    return options.defaultValue;
                }
                return key;
            },
            changeLanguage,
        });
    });

    it('returns translated values and preserves fallback behavior', () => {
        const { result } = renderHook(() => useTranslation());

        expect(result.current.t('known.key')).toBe('translated');
        expect(result.current.t('missing.key', 'fallback text')).toBe('fallback text');
        expect(result.current.t('missing.key', { defaultValue: 'fallback option' })).toBe(
            'fallback option'
        );
    });

    it('normalizes locale and delegates language changes', async () => {
        const { result } = renderHook(() => useTranslation());

        await result.current.i18n.changeLanguage('en-US');
        expect(changeLanguage).toHaveBeenCalledWith('en');
    });

    it('exposes useTranslations compatibility helper', () => {
        const { result } = renderHook(() => useTranslations());
        expect(result.current('known.key')).toBe('translated');
    });
});
