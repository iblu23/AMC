import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../ProcedurePricingConfigEditor', () => ({
    default: ({ value }: { value: unknown }) => (
        <div data-testid="pricing-config-editor">
            Mock pricing editor: {value ? 'configured' : 'empty'}
        </div>
    ),
    createDefaultPricingConfig: vi.fn(() => ({ version: 1, baseCurrency: 'PLN', groups: [] })),
    syncBasePricingConfig: vi.fn((config, price, priceText) => ({
        ...(typeof config === 'object' && config ? config : {}),
        version: 1,
        baseCurrency: 'PLN',
        groups: [],
        metadata: { price, priceText },
    })),
}));

function jsonResponse(body: unknown, init?: { ok?: boolean; status?: number }) {
    return {
        ok: init?.ok ?? true,
        status: init?.status ?? 200,
        text: async () => JSON.stringify(body),
    };
}

describe('PriceManagerUnified', () => {
    beforeEach(() => {
        vi.clearAllMocks();

        vi.stubGlobal(
            'fetch',
            vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
                const url = String(
                    typeof input === 'string'
                        ? input
                        : input instanceof URL
                          ? input.toString()
                          : input.url
                );
                const method =
                    input instanceof Request
                        ? input.method
                        : (init?.method?.toUpperCase() ?? 'GET');

                if (url.endsWith('/api/price-management') && method === 'POST') {
                    return jsonResponse({ success: true, data: { id: 77 } }, { status: 201 });
                }

                if (url.includes('/api/price-management?action=stats')) {
                    return jsonResponse({
                        success: true,
                        data: {
                            total_procedures: 1,
                            active_procedures: 1,
                            archived_procedures: 0,
                            categories_count: 1,
                            average_price: 3900,
                            min_price: 3900,
                            max_price: 3900,
                            doctor_overrides_count: 0,
                            recent_changes_count: 1,
                        },
                    });
                }

                if (url.includes('/api/price-management?action=categories')) {
                    return jsonResponse({
                        success: true,
                        data: [{ category: 'Chirurgia plastyczna', count: 1, avgPrice: 3900 }],
                    });
                }

                if (url.includes('/api/exchange-rates/settings')) {
                    return jsonResponse({
                        success: true,
                        data: {
                            settings: {
                                EUR: {
                                    marginBps: 0,
                                    roundingMode: 'HALF_UP',
                                    roundingIncrement: 1,
                                },
                                USD: {
                                    marginBps: 0,
                                    roundingMode: 'HALF_UP',
                                    roundingIncrement: 1,
                                },
                            },
                        },
                    });
                }

                if (url.includes('/api/exchange-rates')) {
                    return jsonResponse({ success: true, data: null });
                }

                if (url.includes('/api/procedures')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 11,
                                name: 'Plastyka powiek',
                                pricing_config: { version: 1, baseCurrency: 'PLN', groups: [] },
                            },
                        ],
                    });
                }

                if (url.includes('/api/price-management?')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 11,
                                name: 'Plastyka powiek',
                                slug: 'plastyka-powiek',
                                category: 'Chirurgia plastyczna',
                                subcategory: 'Twarz',
                                description: 'Opis',
                                price: 3900,
                                price_text: '3 900 zł',
                                pricing_config: {
                                    version: 1,
                                    baseCurrency: 'PLN',
                                    groups: [],
                                },
                                duration_minutes: 90,
                                image_url: null,
                                is_active: true,
                                is_archived: false,
                                is_price_list_only: false,
                                is_featured: false,
                                service_id: null,
                                service_name: null,
                                assigned_staff_count: 0,
                                assigned_staff_ids: [],
                                doctor_override_count: 0,
                                created_at: '2026-03-12T10:00:00.000Z',
                                updated_at: '2026-03-12T10:00:00.000Z',
                            },
                        ],
                        pagination: {
                            page: 1,
                            limit: 50,
                            total: 1,
                            totalPages: 1,
                        },
                    });
                }

                if (url.includes('/api/price-management/11')) {
                    return jsonResponse({ success: true });
                }

                throw new Error(`Unhandled fetch mock for ${url}`);
            })
        );
    });

    it('shows the inline detailed price editor in the prices tab after clicking edit', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalled();
        });

        await user.click(screen.getByRole('button', { name: 'Cennik' }));

        expect(screen.getByText('Szczegółowy edytor cen')).toBeInTheDocument();
        expect(
            screen.getByText(
                /Zaawansowana konfiguracja cenowa jest dostępna wyłącznie w zakładce Cennik/i
            )
        ).toBeInTheDocument();

        await user.click(screen.getByTitle('Edytuj cenę'));

        expect(screen.getAllByText('Plastyka powiek').length).toBeGreaterThan(0);
        expect(screen.getByTestId('pricing-config-editor')).toBeInTheDocument();
        expect(
            screen.getByRole('button', { name: 'Zamknij szczegółowy edytor cen' })
        ).toBeInTheDocument();
    });

    it('creates a standalone price list entry from the prices page', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalled();
        });

        await user.click(screen.getAllByRole('button', { name: 'Dodaj pozycję cennika' })[0]);

        expect(screen.getByText('Nowa pozycja cennika')).toBeInTheDocument();

        await user.type(screen.getByLabelText('Nazwa pozycji *'), 'Pakiet VIP');
        await user.type(screen.getByLabelText('Kategoria'), 'Pakiety');
        await user.type(screen.getByLabelText('Cena (PLN)'), '2500');

        await user.click(screen.getByRole('button', { name: 'Utwórz pozycję' }));

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/price-management'),
                expect.objectContaining({ method: 'POST' })
            );
        });
    });
});
