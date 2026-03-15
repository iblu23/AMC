import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import Pricing from '../Pricing';

const usePriceListMock = vi.fn();

vi.mock('react-i18next', () => ({
    useTranslation: () => ({
        t: (key: string, options?: unknown) => {
            if (key === 'pricing.visibleItems' && options && typeof options === 'object') {
                const count = (options as { count?: number }).count ?? 0;
                return `${count} items`;
            }

            if (key === 'pricing.visibleCategories' && options && typeof options === 'object') {
                const count = (options as { count?: number }).count ?? 0;
                return `${count} categories`;
            }

            if (typeof options === 'string') {
                return options;
            }

            if (options && typeof options === 'object' && 'defaultValue' in options) {
                return String((options as { defaultValue?: string }).defaultValue ?? key);
            }

            const translations: Record<string, string> = {
                'pricing.title': 'Price',
                'pricing.titleHighlight': 'List',
                'pricing.subtitle': 'Transparent pricing',
                'pricing.menuBadge': 'Menu',
                'pricing.lowestSummary': 'Lowest summary',
                'pricing.currencyLabel': 'Currency',
                'pricing.currencyOptions.PLN': 'PLN',
                'pricing.currencyOptions.EUR': 'EUR',
                'pricing.currencyOptions.USD': 'USD',
                'pricing.priceSourceDoctor': 'Doctor price',
                'pricing.priceSourceDefault': 'Default price',
                'pricing.downloadButton': 'Download',
                'pricing.emptyState': 'No data',
            };

            return translations[key] ?? key;
        },
        i18n: {
            language: 'pl',
            resolvedLanguage: 'pl',
        },
    }),
}));

vi.mock('framer-motion', () => ({
    motion: {
        div: ({
            children,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            whileInView: _whileInView,
            whileHover: _whileHover,
            whileTap: _whileTap,
            viewport: _viewport,
            transition: _transition,
            ...props
        }: {
            children?: React.ReactNode;
            [key: string]: unknown;
        }) => <div {...props}>{children}</div>,
        h1: ({
            children,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            whileInView: _whileInView,
            whileHover: _whileHover,
            whileTap: _whileTap,
            viewport: _viewport,
            transition: _transition,
            ...props
        }: {
            children?: React.ReactNode;
            [key: string]: unknown;
        }) => <h1 {...props}>{children}</h1>,
        p: ({
            children,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            whileInView: _whileInView,
            whileHover: _whileHover,
            whileTap: _whileTap,
            viewport: _viewport,
            transition: _transition,
            ...props
        }: {
            children?: React.ReactNode;
            [key: string]: unknown;
        }) => <p {...props}>{children}</p>,
        button: ({
            children,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            whileInView: _whileInView,
            whileHover: _whileHover,
            whileTap: _whileTap,
            viewport: _viewport,
            transition: _transition,
            ...props
        }: {
            children?: React.ReactNode;
            [key: string]: unknown;
        }) => <button {...props}>{children}</button>,
        a: ({
            children,
            initial: _initial,
            animate: _animate,
            exit: _exit,
            whileInView: _whileInView,
            whileHover: _whileHover,
            whileTap: _whileTap,
            viewport: _viewport,
            transition: _transition,
            ...props
        }: {
            children?: React.ReactNode;
            [key: string]: unknown;
        }) => <a {...props}>{children}</a>,
    },
}));

vi.mock('next/image', () => ({
    default: ({ alt, fill: _fill, ...props }: { alt: string; [key: string]: unknown }) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img alt={alt} {...props} />
    ),
}));

vi.mock('../SectionIntroBackground', () => ({
    default: () => null,
}));

vi.mock('../PriceDetailModal', () => ({
    default: () => null,
}));

vi.mock('../../hooks/useApi', () => ({
    usePriceList: (...args: unknown[]) => usePriceListMock(...args),
}));

const getCurrencyPreferenceMock = vi.fn();
const updateCurrencyPreferenceMock = vi.fn();

vi.mock('@/services/api', () => ({
    apiService: {
        getCurrencyPreference: (...args: unknown[]) => getCurrencyPreferenceMock(...args),
        updateCurrencyPreference: (...args: unknown[]) => updateCurrencyPreferenceMock(...args),
    },
}));

vi.mock('@/lib/client-logger', () => ({
    logger: {
        warn: vi.fn(),
        error: vi.fn(),
    },
}));

describe('Pricing deduplication', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        getCurrencyPreferenceMock.mockResolvedValue({
            data: {
                currency: 'PLN',
            },
        });

        updateCurrencyPreferenceMock.mockResolvedValue({ success: true });

        usePriceListMock.mockReturnValue({
            data: [
                {
                    category: 'Face',
                    items: [
                        {
                            id: 101,
                            slug: 'test-procedure',
                            name: 'Test Procedure',
                            description: null,
                            durationMinutes: 60,
                            price: '10 000 PLN',
                            pricePln: 10000,
                            currency: 'PLN',
                            priceSource: 'default',
                            staffName: null,
                            availablePrices: [
                                {
                                    description: null,
                                    price: '10 000 PLN',
                                    pricePln: 10000,
                                    currency: 'PLN',
                                    staffNames: [],
                                },
                                {
                                    description: null,
                                    price: '10 000 PLN',
                                    pricePln: 10000,
                                    currency: 'PLN',
                                    staffNames: ['Dr. Anna'],
                                },
                                {
                                    description: 'Promo',
                                    price: '12 000 PLN',
                                    pricePln: 12000,
                                    currency: 'PLN',
                                    staffNames: ['Dr. Anna'],
                                },
                                {
                                    description: 'Promo',
                                    price: '12 000 PLN',
                                    pricePln: 12000,
                                    currency: 'PLN',
                                    staffNames: ['Dr. Anna'],
                                },
                            ],
                            pricingSummary: null,
                        },
                    ],
                },
            ],
            meta: undefined,
            loading: false,
            error: null,
        });
    });

    it('hides duplicated primary price badges and keeps unique alternate options', async () => {
        render(<Pricing />);

        await waitFor(() => {
            expect(screen.getByText('Test Procedure')).toBeInTheDocument();
        });

        expect(screen.queryByText('Available price: 10 000 PLN')).not.toBeInTheDocument();
        expect(screen.getByText('Available price: 10 000 PLN • Dr. Anna')).toBeInTheDocument();

        const promoBadges = screen.getAllByText('Promo: 12 000 PLN • Dr. Anna');
        expect(promoBadges).toHaveLength(1);
    });
});
