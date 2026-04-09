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

vi.mock('@/lib/client-logger', () => ({
    logger: {
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    },
}));

function jsonResponse(body: unknown, init?: { ok?: boolean; status?: number }) {
    return {
        ok: init?.ok ?? true,
        status: init?.status ?? 200,
        json: async () => body,
        text: async () => JSON.stringify(body),
    };
}

const MOCK_ENTRIES = [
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
        pricing_config: { version: 1, baseCurrency: 'PLN', groups: [] },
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
        pricing_config: { version: 1, baseCurrency: 'PLN', groups: [] },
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
];

const MOCK_ARCHIVED_ENTRIES = [
    {
        ...MOCK_ENTRIES[0],
        is_active: false,
        is_archived: true,
    },
];

describe('PriceManagerUnified', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        let staff8ConflictObserved = false;
        vi.stubGlobal(
            'confirm',
            vi.fn(() => true)
        );
        vi.stubGlobal('alert', vi.fn());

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

                // POST to price-management (create entry, or category/procedure-name management)
                if (url.endsWith('/api/price-management') && method === 'POST') {
                    return jsonResponse({ success: true, data: { id: 77 } }, { status: 201 });
                }

                // Categories
                if (url.includes('/api/price-management?action=categories')) {
                    return jsonResponse({
                        success: true,
                        data: [{ category: 'Chirurgia plastyczna', count: 2, avgPrice: 2175 }],
                    });
                }

                // Dropdown options (categories + procedure names lists)
                if (url.includes('/api/price-management?action=dropdown-options')) {
                    return jsonResponse({
                        success: true,
                        data: {
                            categories: ['Chirurgia plastyczna'],
                            procedureNames: ['Plastyka powiek', 'Konsultacja specjalistyczna'],
                            procedureOptions: [
                                {
                                    id: 11,
                                    name: 'Plastyka powiek',
                                    slug: 'plastyka-powiek',
                                    category: 'Chirurgia plastyczna',
                                    subcategory: 'Twarz',
                                    duration_minutes: 90,
                                    is_active: true,
                                },
                                {
                                    id: 12,
                                    name: 'Konsultacja specjalistyczna',
                                    slug: 'konsultacja-specjalistyczna',
                                    category: 'Chirurgia plastyczna',
                                    subcategory: 'Konsultacje',
                                    duration_minutes: 30,
                                    is_active: true,
                                },
                            ],
                            additionalCostLabels: ['Znieczulenie'],
                            subcategories: [
                                {
                                    id: 1,
                                    name: 'Twarz',
                                    slug: 'twarz',
                                    description: null,
                                    order_index: 0,
                                    is_visible: true,
                                    is_deleted: false,
                                    created_at: '2026-03-12T10:00:00.000Z',
                                    updated_at: '2026-03-12T10:00:00.000Z',
                                },
                                {
                                    id: 2,
                                    name: 'Konsultacje',
                                    slug: 'konsultacje',
                                    description: null,
                                    order_index: 1,
                                    is_visible: true,
                                    is_deleted: false,
                                    created_at: '2026-03-12T10:00:00.000Z',
                                    updated_at: '2026-03-12T10:00:00.000Z',
                                },
                            ],
                        },
                    });
                }

                // Managed categories
                if (url.includes('/api/price-management?action=manage-categories')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 1,
                                name: 'Chirurgia plastyczna',
                                order_index: 0,
                            },
                        ],
                    });
                }

                // Managed procedure names
                if (url.includes('/api/price-management?action=manage-procedure-names')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 1,
                                name: 'Plastyka powiek',
                                procedure_id: 11,
                            },
                            {
                                id: 2,
                                name: 'Konsultacja specjalistyczna',
                                procedure_id: 12,
                            },
                        ],
                    });
                }

                // Managed additional cost labels
                if (url.includes('/api/price-management?action=manage-additional-cost-labels')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 1,
                                name: 'Znieczulenie',
                                order_index: 0,
                            },
                        ],
                    });
                }

                if (url.includes('/api/price-management?action=manage-subcategories')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 1,
                                name: 'Twarz',
                                slug: 'twarz',
                                description: null,
                                order_index: 0,
                                is_visible: true,
                                is_deleted: false,
                                created_at: '2026-03-12T10:00:00.000Z',
                                updated_at: '2026-03-12T10:00:00.000Z',
                            },
                            {
                                id: 2,
                                name: 'Konsultacje',
                                slug: 'konsultacje',
                                description: null,
                                order_index: 1,
                                is_visible: true,
                                is_deleted: false,
                                created_at: '2026-03-12T10:00:00.000Z',
                                updated_at: '2026-03-12T10:00:00.000Z',
                            },
                        ],
                    });
                }

                // Exchange rates settings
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

                // Exchange rates
                if (url.includes('/api/exchange-rates')) {
                    return jsonResponse({ success: true, data: null });
                }

                // Available doctors
                if (url.includes('/api/procedures/doctors')) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 7,
                                name: 'Dr Anna Kowalska',
                                title: 'Chirurg plastyczny',
                                specialization: 'Twarz',
                            },
                            {
                                id: 8,
                                name: 'Dr Jan Nowak',
                                title: 'Chirurg plastyczny',
                                specialization: 'Ciało',
                            },
                        ],
                    });
                }

                // Doctor prices GET with specific lookup
                if (
                    url.includes('/api/procedures/doctor-prices') &&
                    url.includes('procedure_id=11') &&
                    method === 'GET'
                ) {
                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 101,
                                procedure_id: 11,
                                staff_id: 7,
                                staff_name: 'Dr Anna Kowalska',
                                staff_title: 'Chirurg plastyczny',
                                price: 4200,
                                price_text: '4 200 zł',
                                pricing_config: { version: 1, baseCurrency: 'PLN', groups: [] },
                                created_at: '2026-03-12T10:00:00.000Z',
                                updated_at: '2026-03-12T10:00:00.000Z',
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
                                procedure_id: 11,
                                staff_id: 7,
                                staff_name: 'Dr Anna Kowalska',
                                price: 4200,
                                price_text: '4 200 zł',
                                pricing_config: { version: 1, baseCurrency: 'PLN', groups: [] },
                                created_at: '2026-03-12T10:00:00.000Z',
                                updated_at: '2026-03-12T10:00:00.000Z',
                            },
                        ],
                    });
                }

                if (
                    url.includes('/api/procedures/doctor-prices') &&
                    url.includes('staff_id=8') &&
                    url.includes('procedure_id=77') &&
                    method === 'GET'
                ) {
                    if (!staff8ConflictObserved) {
                        return jsonResponse({ success: true, data: [] });
                    }

                    return jsonResponse({
                        success: true,
                        data: [
                            {
                                id: 202,
                                procedure_id: 11,
                                staff_id: 8,
                                staff_name: 'Dr Jan Nowak',
                                price: 4200,
                                price_text: '4 200 zł',
                                pricing_config: { version: 1, baseCurrency: 'PLN', groups: [] },
                                created_at: '2026-03-12T10:00:00.000Z',
                                updated_at: '2026-03-12T10:00:00.000Z',
                            },
                        ],
                    });
                }

                // Doctor prices POST
                if (url.includes('/api/procedures/doctor-prices') && method === 'POST') {
                    const body = init?.body ? JSON.parse(String(init.body)) : null;
                    if (body?.staff_id === 8 && body?.procedure_id === 77) {
                        staff8ConflictObserved = true;
                        return jsonResponse(
                            {
                                success: false,
                                error: 'Doctor already has a custom price for this procedure',
                            },
                            { ok: false, status: 409 }
                        );
                    }

                    return jsonResponse({ success: true, data: { id: 101 } }, { status: 201 });
                }

                // Doctor prices PUT
                if (url.includes('/api/procedures/doctor-prices/101') && method === 'PUT') {
                    return jsonResponse({ success: true, data: { id: 101 } });
                }

                if (url.includes('/api/procedures/doctor-prices/202') && method === 'PUT') {
                    return jsonResponse({ success: true, data: { id: 202 } });
                }

                // Generic doctor prices GET
                if (url.includes('/api/procedures/doctor-prices') && method === 'GET') {
                    return jsonResponse({ success: true, data: [] });
                }

                // Archive
                if (url.includes('/api/price-management/archive') && method === 'POST') {
                    return jsonResponse({ success: true, data: { archived: 2 } });
                }

                // Permanent delete
                if (url.includes('/api/price-management/delete') && method === 'POST') {
                    return jsonResponse({ success: true, data: { deleted: 1 } });
                }

                // Update single entry
                if (/\/api\/price-management\/\d+/.test(url) && method === 'PATCH') {
                    return jsonResponse({ success: true });
                }

                // Activate/deactivate procedure
                if (/\/api\/procedures\/\d+/.test(url) && method === 'PUT') {
                    return jsonResponse({ success: true });
                }

                // Default price-management GET with entries
                if (url.includes('/api/price-management')) {
                    if (url.includes('status=archived')) {
                        return jsonResponse({
                            success: true,
                            data: MOCK_ARCHIVED_ENTRIES,
                            pagination: { page: 1, limit: 50, total: 1, totalPages: 1 },
                        });
                    }

                    return jsonResponse({
                        success: true,
                        data: MOCK_ENTRIES,
                        pagination: { page: 1, limit: 50, total: 2, totalPages: 1 },
                    });
                }

                throw new Error(`Unhandled fetch mock for ${method} ${url}`);
            })
        );
    });

    it('renders entries directly in the list view', async () => {
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Zarządzanie cenami')).toBeInTheDocument();
        });

        expect(screen.getByText('Plastyka powiek')).toBeInTheDocument();
        expect(screen.getByText('Konsultacja specjalistyczna')).toBeInTheDocument();
        expect(screen.getAllByText('Chirurgia plastyczna').length).toBeGreaterThan(0);
    });

    it('opens create form when clicking the add button', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Zarządzanie cenami')).toBeInTheDocument();
        });

        await user.click(screen.getByText('Dodaj pozycję'));

        expect(screen.getByText('Nowa pozycja cennika')).toBeInTheDocument();
        expect(screen.getByText('Utwórz pozycję')).toBeInTheDocument();
        expect(screen.getByLabelText('Kategoria')).toBeInTheDocument();
        expect(screen.getByLabelText('Nazwa zabiegu')).toBeInTheDocument();
    });

    it('opens edit form when clicking edit button on a row', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Plastyka powiek')).toBeInTheDocument();
        });

        await user.click(screen.getAllByTitle('Edytuj')[0]);

        expect(screen.getByText('Edytuj pozycję cennika')).toBeInTheDocument();
        expect(screen.getByText('Zapisz zmiany')).toBeInTheDocument();
        expect(screen.getByTestId('pricing-config-editor')).toBeInTheDocument();
    });

    it('submits a new entry via the create form', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Zarządzanie cenami')).toBeInTheDocument();
        });

        await user.click(screen.getByText('Dodaj pozycję'));

        // Link a canonical procedure and let the form prefill fields.
        const linkedProcedureSelect = screen.getByLabelText('Powiązana procedura');
        await user.selectOptions(linkedProcedureSelect, '11');

        // Enter price
        const priceInput = screen.getByLabelText('Cena (PLN)');
        await user.clear(priceInput);
        await user.type(priceInput, '5000');

        // Submit
        await user.click(screen.getByText('Utwórz pozycję'));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const postCall = calls.find(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).endsWith('/api/price-management') &&
                    (fetchInit as RequestInit | undefined)?.method === 'POST'
            );

            expect(postCall).toBeTruthy();

            const payload = JSON.parse(String((postCall?.[1] as RequestInit).body));
            expect(payload.name).toBe('Plastyka powiek');
            expect(payload.procedure_id).toBe(11);
            expect(payload.category).toBe('Chirurgia plastyczna');
        });
    });

    it('submits additional cost range in create payload', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Zarządzanie cenami')).toBeInTheDocument();
        });

        await user.click(screen.getByText('Dodaj pozycję'));

        await user.selectOptions(screen.getByLabelText('Kategoria'), 'Chirurgia plastyczna');
        await user.selectOptions(screen.getByLabelText('Nazwa zabiegu'), 'Plastyka powiek');

        await user.selectOptions(screen.getByLabelText('Etykieta kosztu'), 'Znieczulenie');
        await user.selectOptions(screen.getByLabelText('Typ kosztu'), 'Zakres');
        await user.type(screen.getByPlaceholderText('Kwota od (PLN)'), '600');
        await user.type(screen.getByPlaceholderText('Kwota do (PLN)'), '1200');

        await user.click(screen.getByText('Utwórz pozycję'));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const postCall = calls.find(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).endsWith('/api/price-management') &&
                    (fetchInit as RequestInit | undefined)?.method === 'POST'
            );

            expect(postCall).toBeTruthy();

            const payload = JSON.parse(String((postCall?.[1] as RequestInit).body));
            expect(payload.additional_costs).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        label: 'Znieczulenie',
                        amountMode: 'range',
                        amount: 600,
                        amountMin: 600,
                        amountMax: 1200,
                    }),
                ])
            );
        });
    });

    it('submits multiple exact additional costs in create payload', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Zarządzanie cenami')).toBeInTheDocument();
        });

        await user.click(screen.getByText('Dodaj pozycję'));

        await user.selectOptions(screen.getByLabelText('Kategoria'), 'Chirurgia plastyczna');
        await user.selectOptions(screen.getByLabelText('Nazwa zabiegu'), 'Plastyka powiek');

        const firstLabelSelect = screen.getAllByLabelText('Etykieta kosztu')[0];
        await user.selectOptions(firstLabelSelect, 'Znieczulenie');
        const firstAmountInput = screen.getAllByPlaceholderText('Kwota (PLN)')[0];
        await user.type(firstAmountInput, '600');

        await user.click(screen.getByText('Dodaj koszt'));

        const labelSelects = screen.getAllByLabelText('Etykieta kosztu');
        await user.selectOptions(labelSelects[1], 'Znieczulenie');
        const amountInputs = screen.getAllByPlaceholderText('Kwota (PLN)');
        await user.type(amountInputs[1], '900');

        await user.click(screen.getByText('Utwórz pozycję'));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const postCall = calls.find(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).endsWith('/api/price-management') &&
                    (fetchInit as RequestInit | undefined)?.method === 'POST'
            );

            expect(postCall).toBeTruthy();

            const payload = JSON.parse(String((postCall?.[1] as RequestInit).body));
            expect(payload.additional_costs).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({ label: 'Znieczulenie', amount: 600 }),
                    expect.objectContaining({ label: 'Znieczulenie', amount: 900 }),
                ])
            );
            expect(payload.additional_costs).toHaveLength(2);
        });
    });

    it('updates existing doctor override on edit without creating duplicate override', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Plastyka powiek')).toBeInTheDocument();
        });

        await user.click(screen.getAllByTitle('Edytuj')[0]);

        await waitFor(() => {
            expect(screen.getByText('Edytuj pozycję cennika')).toBeInTheDocument();
        });

        await user.click(screen.getByText('Zapisz zmiany'));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const updateCall = calls.find(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).includes('/api/procedures/doctor-prices/101') &&
                    (fetchInit as RequestInit | undefined)?.method === 'PUT'
            );
            expect(updateCall).toBeTruthy();

            const createCalls = calls.filter(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).endsWith('/api/procedures/doctor-prices') &&
                    (fetchInit as RequestInit | undefined)?.method === 'POST'
            );
            expect(createCalls.length).toBe(0);
        });
    });

    it('falls back to update when creating doctor override returns 409 conflict', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Zarządzanie cenami')).toBeInTheDocument();
        });

        await user.click(screen.getByText('Dodaj pozycję'));

        const categorySelect = screen.getByLabelText('Kategoria');
        await user.selectOptions(categorySelect, 'Chirurgia plastyczna');
        const nameSelect = screen.getByLabelText('Nazwa zabiegu');
        await user.selectOptions(nameSelect, 'Plastyka powiek');

        await user.click(screen.getByRole('button', { name: /Dodaj lekarza/i }));
        await user.click(screen.getByRole('button', { name: /Dodaj lekarza/i }));

        await user.click(screen.getByText('Utwórz pozycję'));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;

            const conflictCreateCall = calls.find(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).endsWith('/api/procedures/doctor-prices') &&
                    (fetchInit as RequestInit | undefined)?.method === 'POST' &&
                    JSON.parse(String((fetchInit as RequestInit | undefined)?.body ?? '{}'))
                        .staff_id === 8 &&
                    JSON.parse(String((fetchInit as RequestInit | undefined)?.body ?? '{}'))
                        .procedure_id === 77
            );
            expect(conflictCreateCall).toBeTruthy();

            const fallbackUpdateCall = calls.find(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).includes('/api/procedures/doctor-prices/202') &&
                    (fetchInit as RequestInit | undefined)?.method === 'PUT'
            );
            expect(fallbackUpdateCall).toBeTruthy();
        });
    });

    it('archives multiple selected entries via bulk action', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Plastyka powiek')).toBeInTheDocument();
        });

        const checkboxes = screen.getAllByRole('checkbox');
        await user.click(checkboxes[1]);
        await user.click(checkboxes[2]);

        expect(screen.getByText('Zaznaczono: 2')).toBeInTheDocument();

        await user.click(screen.getByText('Do archiwum'));

        await waitFor(() => {
            const calls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
            const archiveCall = calls.find(
                ([fetchUrl, fetchInit]) =>
                    String(fetchUrl).includes('/api/price-management/archive') &&
                    (fetchInit as RequestInit | undefined)?.method === 'POST'
            );

            expect(archiveCall).toBeTruthy();

            const payload = JSON.parse(String((archiveCall?.[1] as RequestInit).body));
            expect(payload.ids).toEqual(expect.arrayContaining([11, 12]));
        });
    });

    it('shows archive action for active rows and delete action for archived rows', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Plastyka powiek')).toBeInTheDocument();
        });

        // Active rows show archive buttons
        expect(screen.getAllByTitle('Archiwizuj').length).toBeGreaterThan(0);

        // Switch to archived status via the status filter
        const statusSelect = screen.getByRole('combobox', { name: /Status/i });
        await user.selectOptions(statusSelect, 'archived');

        // Archived rows show permanent delete and restore buttons
        await waitFor(() => {
            expect(screen.getAllByTitle('Usuń trwale').length).toBeGreaterThan(0);
            expect(screen.getAllByTitle('Przywróć').length).toBeGreaterThan(0);
        });
    });

    it('closes the form when cancel is clicked', async () => {
        const user = userEvent.setup();
        const { default: PriceManagerUnified } = await import('../PriceManagerUnified');

        render(<PriceManagerUnified />);

        await waitFor(() => {
            expect(screen.getByText('Zarządzanie cenami')).toBeInTheDocument();
        });

        await user.click(screen.getByText('Dodaj pozycję'));
        expect(screen.getByText('Nowa pozycja cennika')).toBeInTheDocument();

        await user.click(screen.getByLabelText('Zamknij formularz'));
        expect(screen.queryByText('Nowa pozycja cennika')).not.toBeInTheDocument();
    });
});
