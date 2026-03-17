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

vi.mock('../AIFormFillButton', () => ({
    default: ({ onFill }: { onFill: (data: Record<string, string | number>) => void }) => (
        <button
            type="button"
            aria-label="AI fill mock"
            onClick={() => {
                onFill({
                    name: 'AI Pakiet Premium',
                    category: 'Chirurgia plastyczna',
                    subcategory: '',
                    subcategory_candidates: 'Twarz, Rekonstrukcja',
                    description: 'Automatycznie wygenerowany opis AI.',
                    duration_minutes: 120,
                    price: 12900,
                    price_text: 'od 12 900 zł',
                    section_blueprint_json: JSON.stringify([
                        {
                            name: 'Znieczulenie',
                            selectionMode: 'single',
                            components: [
                                {
                                    name: 'Znieczulenie ogólne',
                                    amountPln: 1500,
                                    type: 'anesthesia',
                                    chargeType: 'additional',
                                    recurrence: 'one_time',
                                },
                            ],
                        },
                        {
                            name: 'Pobyt',
                            selectionMode: 'multiple',
                            components: [
                                {
                                    name: 'Dodatkowa doba',
                                    amountPln: 450,
                                    type: 'accommodation',
                                    chargeType: 'additional',
                                    recurrence: 'per_day',
                                },
                            ],
                        },
                    ]),
                });
            }}
        >
            AI fill mock
        </button>
    ),
}));

function jsonResponse(body: unknown, init?: { ok?: boolean; status?: number }) {
    return {
        ok: init?.ok ?? true,
        status: init?.status ?? 200,
        json: async () => body,
        text: async () => JSON.stringify(body),
    };
}

describe('PriceManagerUnified', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubGlobal(
            'confirm',
            vi.fn(() => true)
        );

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

                if (url.includes('/api/dashboard/prerequisites')) {
                    return jsonResponse({
                        success: true,
                        data: {
                            ready: true,
                            missingPrerequisites: [],
                            checks: {
                                jwtSecret: {
                                    ok: true,
                                    configured: true,
                                    requiredInProduction: false,
                                },
                                database: { ok: true },
                                fxTables: {
                                    ok: true,
                                    missing: [],
                                    present: [
                                        'exchange_rates',
                                        'exchange_rate_settings',
                                        'exchange_rate_audit_log',
                                    ],
                                },
                            },
                        },
                    });
                }

                if (url.includes('/api/price-management?action=stats')) {
                    return jsonResponse({
                        success: true,
                        data: {
                            total_entries: 1,
                            active_entries: 1,
                            archived_entries: 0,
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

                if (url.includes('/api/staff/available?doctors_only=true')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 7,
                                name: 'Dr Anna Kowalska',
                                title: 'Chirurg plastyczny',
                                specialization: 'Twarz',
                            },
                        ],
                    });
                }

                if (
                    url.includes('/api/procedures/doctor-prices') &&
                    url.includes('staff_id=7') &&
                    url.includes('procedure_id=11') &&
                    method === 'GET'
                ) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 101,
                                price_catalog_entry_id: 11,
                                procedure_id: 11,
                                procedure_name: 'Plastyka powiek',
                                procedure_slug: 'plastyka-powiek',
                                procedure_category: 'Chirurgia plastyczna',
                                staff_id: 7,
                                staff_name: 'Dr Anna Kowalska',
                                staff_title: 'Chirurg plastyczny',
                                price: 4200,
                                price_text: '4 200 zł',
                                pricing_config: {
                                    version: 1,
                                    baseCurrency: 'PLN',
                                    groups: [],
                                },
                                default_price: 3900,
                                default_price_text: '3 900 zł',
                                default_pricing_config: {
                                    version: 1,
                                    baseCurrency: 'PLN',
                                    groups: [],
                                },
                                created_at: '2026-03-12T10:00:00.000Z',
                                updated_at: '2026-03-12T10:00:00.000Z',
                            },
                        ],
                    });
                }

                if (url.includes('/api/procedures/doctor-prices') && method === 'POST') {
                    return jsonResponse({ success: true, data: { id: 101 } }, { status: 201 });
                }

                if (url.includes('/api/procedures/doctor-prices/101') && method === 'PUT') {
                    return jsonResponse({ success: true, data: { id: 101 } });
                }

                if (url.includes('/api/procedures/doctor-prices') && method === 'GET') {
                    return jsonResponse({ success: true, data: [] });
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
                            {
                                id: 12,
                                name: 'Konsultacja specjalistyczna',
                                pricing_config: { version: 1, baseCurrency: 'PLN', groups: [] },
                            },
                        ],
                    });
                }

                if (url.includes('/api/price-management?')) {
                    if (url.includes('status=archived')) {
                        return jsonResponse({
                            success: true,
                            data: [
                                {
                                    id: 11,
                                    procedure_id: 11,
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
                                    is_active: false,
                                    is_archived: true,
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

                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 11,
                                procedure_id: 11,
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
                            {
                                id: 12,
                                procedure_id: 12,
                                name: 'Konsultacja specjalistyczna',
                                slug: 'konsultacja-specjalistyczna',
                                category: 'Chirurgia plastyczna',
                                subcategory: 'Konsultacje',
                                description: 'Opis 2',
                                price: 450,
                                price_text: '450 zł',
                                pricing_config: {
                                    version: 1,
                                    baseCurrency: 'PLN',
                                    groups: [],
                                },
                                duration_minutes: 30,
                                image_url: null,
                                is_active: true,
                                is_archived: false,
                                is_price_list_only: true,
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
                            total: 2,
                            totalPages: 1,
                        },
                    });
                }

                if (url.includes('/api/procedures/bulk') && method === 'DELETE') {
                    return jsonResponse({ success: true });
                }

                if (url.includes('/api/price-management/archive') && method === 'POST') {
                    return jsonResponse({ success: true, data: { archived: 2 } });
                }

                if (url.includes('/api/price-management/delete') && method === 'POST') {
                    return jsonResponse({ success: true, data: { deleted: 1 } });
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

        await user.click(screen.getAllByTitle('Edytuj cenę')[0]);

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

    it('applies AI section blueprint into pricing config when creating a price entry', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalled();
        });

        await user.click(screen.getAllByRole('button', { name: 'Dodaj pozycję cennika' })[0]);

        await user.click(screen.getByRole('button', { name: 'AI fill mock' }));

        expect(screen.getByLabelText('Podkategoria')).toHaveValue('Twarz');
        expect(screen.getByLabelText('Nazwa pozycji *')).toHaveValue('AI Pakiet Premium');

        await user.click(screen.getByRole('button', { name: 'Utwórz pozycję' }));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const postCall = calls.find(
                ([url, init]) =>
                    String(url).includes('/api/price-management') &&
                    (init as RequestInit | undefined)?.method === 'POST'
            );

            expect(postCall).toBeTruthy();

            const init = postCall?.[1] as RequestInit;
            const payload = JSON.parse(String(init.body));

            expect(payload.subcategory).toBe('Twarz');
            expect(payload.pricing_config.groups).toHaveLength(2);
            expect(payload.pricing_config.groups[0].label.pl).toBe('Znieczulenie');
            expect(payload.pricing_config.groups[0].components[0].type).toBe('anesthesia');
            expect(payload.pricing_config.groups[1].label.pl).toBe('Pobyt');
            expect(payload.pricing_config.groups[1].components[0].recurrence).toBe('per_day');
        });
    });

    it('creates a doctor-specific price from the unified create form when a doctor is selected', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalled();
        });

        await user.click(screen.getAllByRole('button', { name: 'Dodaj pozycję cennika' })[0]);

        await user.type(screen.getByLabelText('Nazwa pozycji *'), 'Pakiet lekarza VIP');
        await user.selectOptions(screen.getByLabelText('Lekarz *'), '7');
        await user.type(screen.getByLabelText('Cena (PLN)'), '5600');

        await user.click(screen.getByRole('button', { name: 'Utwórz pozycję' }));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const doctorCreateCall = calls.find(
                ([url, init]) =>
                    String(url).includes('/api/procedures/doctor-prices') &&
                    (init as RequestInit | undefined)?.method === 'POST'
            );

            expect(doctorCreateCall).toBeTruthy();

            const payload = JSON.parse(String((doctorCreateCall?.[1] as RequestInit).body));
            expect(payload).toMatchObject({
                procedure_id: 77,
                staff_id: 7,
            });
        });
    });

    it('loads and saves doctor-specific pricing inside the inline editor', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalled();
        });

        await user.click(screen.getByRole('button', { name: 'Cennik' }));
        await user.click(screen.getAllByTitle('Edytuj cenę')[0]);
        await user.selectOptions(screen.getByLabelText('Lekarz *'), '7');

        await waitFor(() => {
            expect(screen.getByDisplayValue('4 200 zł')).toBeInTheDocument();
        });

        const priceInput = screen.getByLabelText('Cena (PLN)');
        await user.clear(priceInput);
        await user.type(priceInput, '4700');

        await user.click(screen.getByRole('button', { name: 'Zapisz' }));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const updateCall = calls.find(
                ([url, init]) =>
                    String(url).includes('/api/procedures/doctor-prices/101') &&
                    (init as RequestInit | undefined)?.method === 'PUT'
            );
            const basePriceUpdateCall = calls.find(
                ([url, init]) =>
                    String(url).includes('/api/price-management/11') &&
                    (init as RequestInit | undefined)?.method === 'PATCH'
            );

            expect(updateCall).toBeTruthy();
            expect(basePriceUpdateCall).toBeTruthy();

            const payload = JSON.parse(String((updateCall?.[1] as RequestInit).body));
            const basePayload = JSON.parse(String((basePriceUpdateCall?.[1] as RequestInit).body));
            expect(payload).toMatchObject({
                procedure_id: 11,
                staff_id: 7,
                price: 4700,
            });
            expect(basePayload).toMatchObject({
                price: 4700,
                price_text: '4 200 zł',
            });
        });
    });

    it('archives multiple selected price entries from the bulk actions bar', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalled();
        });

        await user.click(screen.getByRole('button', { name: 'Cennik' }));

        const checkboxes = screen.getAllByRole('checkbox');
        await user.click(checkboxes[1]);
        await user.click(checkboxes[2]);

        expect(screen.getByText('Zaznaczono: 2')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Do archiwum' }));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const archiveCall = calls.find(
                ([url, init]) =>
                    String(url).includes('/api/price-management/archive') &&
                    (init as RequestInit | undefined)?.method === 'POST'
            );

            expect(archiveCall).toBeTruthy();

            const payload = JSON.parse(String((archiveCall?.[1] as RequestInit).body));
            expect(payload.ids).toEqual(expect.arrayContaining([11, 12]));
        });
    });

    it('shows permanent delete action for archived rows and archive action for active rows', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(global.fetch).toHaveBeenCalled();
        });

        await user.click(screen.getByRole('button', { name: 'Cennik' }));
        expect(screen.getAllByTitle('Archiwizuj').length).toBeGreaterThan(0);

        const comboboxes = screen.getAllByRole('combobox');
        await user.selectOptions(comboboxes[1], 'archived');

        await waitFor(() => {
            expect(screen.getAllByTitle('Usuń trwale').length).toBeGreaterThan(0);
        });
    });
});
