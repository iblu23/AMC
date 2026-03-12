import { Plus } from 'lucide-react';
import type {
    ProcedurePriceComponent,
    ProcedurePriceGroup,
    ProcedurePricingConfig,
    ProcedurePricingLocalizedText,
} from '../../services/adminApi';

function buildEditorId(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createLocalizedText(pl = '', en = '', de = ''): ProcedurePricingLocalizedText {
    return { pl, en, de };
}

function createBasePricingComponent(price: number): ProcedurePriceComponent {
    return {
        id: buildEditorId('component'),
        key: 'base-procedure',
        type: 'base',
        label: createLocalizedText('Zabieg podstawowy', 'Base procedure', 'Grundeingriff'),
        amountPln: price,
        chargeType: 'included',
        recurrence: 'one_time',
        defaultSelected: true,
        required: true,
        sortOrder: 0,
    };
}

function createPricingComponent(
    type: ProcedurePriceComponent['type'] = 'addon'
): ProcedurePriceComponent {
    const id = buildEditorId('component');
    return {
        id,
        key: id,
        type,
        label: createLocalizedText('', '', ''),
        amountPln: 0,
        chargeType: type === 'base' ? 'included' : 'additional',
        recurrence: 'one_time',
        defaultSelected: false,
        required: false,
        quantity: null,
        sortOrder: 0,
    };
}

function createPricingGroup(labelPl = 'Nowa grupa cenowa'): ProcedurePriceGroup {
    const id = buildEditorId('group');
    return {
        id,
        key: id,
        label: createLocalizedText(labelPl, '', ''),
        selectionMode: 'multiple',
        isCollapsible: true,
        sortOrder: 0,
        components: [createPricingComponent()],
    };
}

function createDefaultPromotion() {
    const id = buildEditorId('promo');
    return {
        id,
        label: createLocalizedText('Nowa promocja', 'New promotion', 'Neue Aktion'),
        discountType: 'percentage' as const,
        value: 0,
        appliesTo: 'grand_total' as const,
        stackable: true,
    };
}

function createDefaultDynamicRule() {
    const id = buildEditorId('rule');
    return {
        id,
        label: createLocalizedText('Nowa reguła', 'New rule', 'Neue Regel'),
        ruleType: 'weekday' as const,
        adjustmentType: 'percentage' as const,
        value: 0,
        applyOn: 'grand_total' as const,
        conditions: {
            weekdays: [1, 2, 3, 4, 5],
            minQuantity: 1,
        },
    };
}

export function createDefaultPricingConfig(
    price: number,
    priceText: string
): ProcedurePricingConfig {
    return {
        version: 1,
        baseCurrency: 'PLN',
        displayMode: 'from',
        notes: priceText ? createLocalizedText(priceText, '', '') : undefined,
        advanced: {
            promotions: [],
            dynamicRules: [],
            tax: {
                enabled: false,
                rate: 23,
                mode: 'exclusive',
                label: 'VAT',
            },
            cost: {
                baseCostPln: 0,
                overheadCostPln: 0,
                targetMarginPercent: 0,
            },
        },
        groups: [
            {
                id: 'base-group',
                key: 'base-group',
                label: createLocalizedText('Cena podstawowa', 'Base price', 'Grundpreis'),
                selectionMode: 'multiple',
                isCollapsible: false,
                sortOrder: 0,
                components: [createBasePricingComponent(price)],
            },
            {
                id: 'optional-group',
                key: 'optional-group',
                label: createLocalizedText(
                    'Opcje dodatkowe',
                    'Optional add-ons',
                    'Optionale Zusatzleistungen'
                ),
                selectionMode: 'multiple',
                isCollapsible: true,
                sortOrder: 1,
                components: [
                    {
                        id: 'tissue-glue',
                        key: 'tissue-glue',
                        type: 'addon',
                        label: createLocalizedText('Klej tkankowy', 'Tissue glue', 'Gewebekleber'),
                        amountPln: 0,
                        chargeType: 'additional',
                        recurrence: 'one_time',
                        defaultSelected: false,
                        required: false,
                        sortOrder: 0,
                    },
                ],
            },
            {
                id: 'anesthesia-group',
                key: 'anesthesia-group',
                label: createLocalizedText('Znieczulenie', 'Anesthesia', 'Anästhesie'),
                selectionMode: 'single',
                isCollapsible: true,
                sortOrder: 2,
                components: [
                    {
                        id: 'anesthesia-general',
                        key: 'anesthesia-general',
                        type: 'anesthesia',
                        label: createLocalizedText(
                            'Znieczulenie ogólne',
                            'General anesthesia',
                            'Vollnarkose'
                        ),
                        amountPln: 0,
                        chargeType: 'additional',
                        recurrence: 'one_time',
                        defaultSelected: false,
                        required: false,
                        sortOrder: 0,
                    },
                    {
                        id: 'anesthesia-regional',
                        key: 'anesthesia-regional',
                        type: 'anesthesia',
                        label: createLocalizedText(
                            'Znieczulenie przewodowe',
                            'Regional anesthesia',
                            'Regionalanästhesie'
                        ),
                        amountPln: 0,
                        chargeType: 'additional',
                        recurrence: 'one_time',
                        defaultSelected: false,
                        required: false,
                        sortOrder: 1,
                    },
                    {
                        id: 'anesthesia-iv-short',
                        key: 'anesthesia-iv-short',
                        type: 'anesthesia',
                        label: createLocalizedText(
                            'Znieczulenie krótkie dożylne',
                            'Short IV anesthesia',
                            'Kurze intravenöse Anästhesie'
                        ),
                        amountPln: 0,
                        chargeType: 'additional',
                        recurrence: 'one_time',
                        defaultSelected: false,
                        required: false,
                        sortOrder: 2,
                    },
                ],
            },
            {
                id: 'accommodation-group',
                key: 'accommodation-group',
                label: createLocalizedText(
                    'Pobyt i zakwaterowanie',
                    'Stay and accommodation',
                    'Aufenthalt und Unterkunft'
                ),
                selectionMode: 'multiple',
                isCollapsible: true,
                sortOrder: 3,
                components: [
                    {
                        id: 'stay-base',
                        key: 'stay-base',
                        type: 'accommodation',
                        label: createLocalizedText(
                            'Pobyt podstawowy',
                            'Base stay',
                            'Basisaufenthalt'
                        ),
                        amountPln: 0,
                        chargeType: 'included',
                        recurrence: 'one_time',
                        defaultSelected: false,
                        required: false,
                        sortOrder: 0,
                    },
                    {
                        id: 'stay-extra-night',
                        key: 'stay-extra-night',
                        type: 'accommodation',
                        label: createLocalizedText(
                            'Dodatkowa doba',
                            'Extra night',
                            'Zusätzliche Nacht'
                        ),
                        amountPln: 0,
                        chargeType: 'additional',
                        recurrence: 'per_day',
                        billingUnitLabel: createLocalizedText(
                            'Liczba dób',
                            'Number of nights',
                            'Anzahl der Nächte'
                        ),
                        defaultSelected: false,
                        required: false,
                        quantity: { default: 1, min: 0, max: 30, step: 1 },
                        sortOrder: 1,
                    },
                ],
            },
            {
                id: 'supplementary-group',
                key: 'supplementary-group',
                label: createLocalizedText(
                    'Procedury uzupełniające',
                    'Supplementary procedures',
                    'Ergänzende Verfahren'
                ),
                selectionMode: 'multiple',
                isCollapsible: true,
                sortOrder: 4,
                components: [
                    {
                        id: 'chin-liposuction',
                        key: 'chin-liposuction',
                        type: 'supplementary',
                        label: createLocalizedText(
                            'Liposukcja podbródka',
                            'Chin liposuction',
                            'Kinn-Liposuktion'
                        ),
                        amountPln: 0,
                        chargeType: 'additional',
                        recurrence: 'one_time',
                        defaultSelected: false,
                        required: false,
                        sortOrder: 0,
                    },
                    {
                        id: 'bichat-fat-pad-removal',
                        key: 'bichat-fat-pad-removal',
                        type: 'supplementary',
                        label: createLocalizedText(
                            'Poduszki Bichata',
                            'Bichat fat pad removal',
                            'Bichat-Fettkörper-Entfernung'
                        ),
                        amountPln: 0,
                        chargeType: 'additional',
                        recurrence: 'one_time',
                        defaultSelected: false,
                        required: false,
                        sortOrder: 1,
                    },
                ],
            },
        ],
    };
}

export function syncBasePricingConfig(
    config: ProcedurePricingConfig,
    price: number,
    priceText: string
): ProcedurePricingConfig {
    return {
        ...config,
        notes: priceText ? { ...(config.notes || {}), pl: priceText } : config.notes,
        groups: config.groups.map((group, groupIndex) => ({
            ...group,
            components: group.components.map((component, componentIndex) => {
                if (groupIndex === 0 && componentIndex === 0 && component.type === 'base') {
                    return {
                        ...component,
                        amountPln: price,
                    };
                }
                return component;
            }),
        })),
    };
}

interface ProcedurePricingConfigEditorProps {
    value: ProcedurePricingConfig;
    onChange: (nextValue: ProcedurePricingConfig) => void;
}

export default function ProcedurePricingConfigEditor({
    value,
    onChange,
}: ProcedurePricingConfigEditorProps) {
    const updatePricingConfig = (
        updater: (config: ProcedurePricingConfig) => ProcedurePricingConfig
    ) => {
        onChange(updater(value));
    };

    const addPricingGroup = () => {
        updatePricingConfig((config) => ({
            ...config,
            groups: [...config.groups, createPricingGroup()],
        }));
    };

    const removePricingGroup = (groupId: string) => {
        updatePricingConfig((config) => ({
            ...config,
            groups: config.groups.filter((group) => group.id !== groupId),
        }));
    };

    const updatePricingGroup = (
        groupId: string,
        updater: (group: ProcedurePriceGroup) => ProcedurePriceGroup
    ) => {
        updatePricingConfig((config) => ({
            ...config,
            groups: config.groups.map((group) => (group.id === groupId ? updater(group) : group)),
        }));
    };

    const addPricingComponent = (
        groupId: string,
        type: ProcedurePriceComponent['type'] = 'addon'
    ) => {
        updatePricingGroup(groupId, (group) => ({
            ...group,
            components: [...group.components, createPricingComponent(type)],
        }));
    };

    const removePricingComponent = (groupId: string, componentId: string) => {
        updatePricingGroup(groupId, (group) => ({
            ...group,
            components: group.components.filter((component) => component.id !== componentId),
        }));
    };

    const updatePricingComponent = (
        groupId: string,
        componentId: string,
        updater: (component: ProcedurePriceComponent) => ProcedurePriceComponent
    ) => {
        updatePricingGroup(groupId, (group) => ({
            ...group,
            components: group.components.map((component) =>
                component.id === componentId ? updater(component) : component
            ),
        }));
    };

    return (
        <div className="rounded-2xl border border-[#E8ECF0] bg-[#F9FBFD] p-5 space-y-4">
            <div className="flex items-center justify-between gap-4">
                <div>
                    <h4 className="text-lg font-semibold text-[#1A2332]">
                        Konfigurator składników ceny
                    </h4>
                    <p className="text-sm text-[#5A6A7E]">
                        Zarządzaj bazową ceną zabiegu, dodatkami, rodzajami znieczulenia, pobytem
                        oraz przyszłymi komponentami.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={addPricingGroup}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1D5394] px-3 py-2 text-sm font-medium text-white hover:bg-[#174680]"
                >
                    <Plus size={16} /> Dodaj grupę
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        Tryb prezentacji ceny
                    </label>
                    <select
                        value={value.displayMode || 'from'}
                        onChange={(e) =>
                            updatePricingConfig((config) => ({
                                ...config,
                                displayMode: e.target.value as 'from' | 'exact',
                            }))
                        }
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                    >
                        <option value="from">Cena od</option>
                        <option value="exact">Cena dokładna</option>
                    </select>
                </div>
                <div>
                    <label className="block text-sm font-medium text-[#5A6A7E] mb-1">
                        Uwaga do cennika (PL)
                    </label>
                    <input
                        type="text"
                        value={value.notes?.pl || ''}
                        onChange={(e) =>
                            updatePricingConfig((config) => ({
                                ...config,
                                notes: {
                                    ...(config.notes || {}),
                                    pl: e.target.value,
                                },
                            }))
                        }
                        placeholder="np. Dodatkowe opcje wyceniane indywidualnie"
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                    />
                </div>
            </div>

            <div className="rounded-2xl border border-[#D8E2EE] bg-white p-4 space-y-4">
                <h5 className="text-sm font-semibold text-[#1A2332]">Zaawansowane opcje cenowe</h5>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <label className="flex items-center gap-2 text-sm text-[#5A6A7E] pt-7">
                        <input
                            type="checkbox"
                            checked={value.advanced?.tax?.enabled ?? false}
                            onChange={(e) =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        tax: {
                                            enabled: e.target.checked,
                                            rate: config.advanced?.tax?.rate ?? 23,
                                            mode: config.advanced?.tax?.mode ?? 'exclusive',
                                            label: config.advanced?.tax?.label || 'VAT',
                                        },
                                    },
                                }))
                            }
                        />
                        Włącz podatek
                    </label>

                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            Stawka podatku (%)
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={value.advanced?.tax?.rate ?? 23}
                            onChange={(e) =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        tax: {
                                            enabled: config.advanced?.tax?.enabled ?? false,
                                            rate: Number(e.target.value) || 0,
                                            mode: config.advanced?.tax?.mode ?? 'exclusive',
                                            label: config.advanced?.tax?.label || 'VAT',
                                        },
                                    },
                                }))
                            }
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            Tryb podatku
                        </label>
                        <select
                            value={value.advanced?.tax?.mode ?? 'exclusive'}
                            onChange={(e) =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        tax: {
                                            enabled: config.advanced?.tax?.enabled ?? false,
                                            rate: config.advanced?.tax?.rate ?? 23,
                                            mode: e.target.value as 'exclusive' | 'inclusive',
                                            label: config.advanced?.tax?.label || 'VAT',
                                        },
                                    },
                                }))
                            }
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        >
                            <option value="exclusive">Doliczany</option>
                            <option value="inclusive">Wliczony</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            Etykieta podatku
                        </label>
                        <input
                            type="text"
                            value={value.advanced?.tax?.label ?? 'VAT'}
                            onChange={(e) =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        tax: {
                                            enabled: config.advanced?.tax?.enabled ?? false,
                                            rate: config.advanced?.tax?.rate ?? 23,
                                            mode: config.advanced?.tax?.mode ?? 'exclusive',
                                            label: e.target.value,
                                        },
                                    },
                                }))
                            }
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            Koszt bazowy (PLN)
                        </label>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={value.advanced?.cost?.baseCostPln ?? 0}
                            onChange={(e) =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        cost: {
                                            ...(config.advanced?.cost || {}),
                                            baseCostPln: Number(e.target.value) || 0,
                                        },
                                    },
                                }))
                            }
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            Koszt narzutu (PLN)
                        </label>
                        <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={value.advanced?.cost?.overheadCostPln ?? 0}
                            onChange={(e) =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        cost: {
                                            ...(config.advanced?.cost || {}),
                                            overheadCostPln: Number(e.target.value) || 0,
                                        },
                                    },
                                }))
                            }
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                            Cel marży (%)
                        </label>
                        <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={value.advanced?.cost?.targetMarginPercent ?? 0}
                            onChange={(e) =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        cost: {
                                            ...(config.advanced?.cost || {}),
                                            targetMarginPercent: Number(e.target.value) || 0,
                                        },
                                    },
                                }))
                            }
                            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                        />
                    </div>
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h6 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                            Promocje
                        </h6>
                        <button
                            type="button"
                            onClick={() =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        promotions: [
                                            ...(config.advanced?.promotions || []),
                                            createDefaultPromotion(),
                                        ],
                                    },
                                }))
                            }
                            className="inline-flex items-center gap-2 rounded-lg border border-[#1D5394] px-3 py-2 text-sm font-medium text-[#1D5394] hover:bg-[#EAF1FB]"
                        >
                            <Plus size={14} /> Dodaj promocję
                        </button>
                    </div>

                    {(value.advanced?.promotions || []).map((promotion) => (
                        <div
                            key={promotion.id}
                            className="grid grid-cols-1 md:grid-cols-6 gap-2 rounded-xl border border-[#E8ECF0] p-3"
                        >
                            <input
                                type="text"
                                value={promotion.label?.pl || ''}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            promotions: (config.advanced?.promotions || []).map(
                                                (current) =>
                                                    current.id === promotion.id
                                                        ? {
                                                              ...current,
                                                              label: {
                                                                  ...(current.label || {}),
                                                                  pl: e.target.value,
                                                              },
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                placeholder="Nazwa promocji (PL)"
                                className="px-3 py-2 border rounded-lg"
                            />
                            <select
                                value={promotion.discountType}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            promotions: (config.advanced?.promotions || []).map(
                                                (current) =>
                                                    current.id === promotion.id
                                                        ? {
                                                              ...current,
                                                              discountType: e.target.value as
                                                                  | 'percentage'
                                                                  | 'fixed',
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                className="px-3 py-2 border rounded-lg"
                            >
                                <option value="percentage">%</option>
                                <option value="fixed">Kwota</option>
                            </select>
                            <input
                                type="number"
                                value={promotion.value}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            promotions: (config.advanced?.promotions || []).map(
                                                (current) =>
                                                    current.id === promotion.id
                                                        ? {
                                                              ...current,
                                                              value: Number(e.target.value) || 0,
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                className="px-3 py-2 border rounded-lg"
                            />
                            <select
                                value={promotion.appliesTo || 'grand_total'}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            promotions: (config.advanced?.promotions || []).map(
                                                (current) =>
                                                    current.id === promotion.id
                                                        ? {
                                                              ...current,
                                                              appliesTo: e.target.value as
                                                                  | 'grand_total'
                                                                  | 'included'
                                                                  | 'additional',
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                className="px-3 py-2 border rounded-lg"
                            >
                                <option value="grand_total">Całość</option>
                                <option value="included">W cenie</option>
                                <option value="additional">Dodatki</option>
                            </select>
                            <label className="flex items-center gap-2 text-xs text-[#5A6A7E]">
                                <input
                                    type="checkbox"
                                    checked={promotion.stackable ?? true}
                                    onChange={(e) =>
                                        updatePricingConfig((config) => ({
                                            ...config,
                                            advanced: {
                                                ...(config.advanced || {}),
                                                promotions: (config.advanced?.promotions || []).map(
                                                    (current) =>
                                                        current.id === promotion.id
                                                            ? {
                                                                  ...current,
                                                                  stackable: e.target.checked,
                                                              }
                                                            : current
                                                ),
                                            },
                                        }))
                                    }
                                />
                                Łączona
                            </label>
                            <button
                                type="button"
                                onClick={() =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            promotions: (config.advanced?.promotions || []).filter(
                                                (current) => current.id !== promotion.id
                                            ),
                                        },
                                    }))
                                }
                                className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                            >
                                Usuń
                            </button>
                        </div>
                    ))}
                </div>

                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h6 className="text-xs font-semibold uppercase tracking-wide text-[#5A6A7E]">
                            Reguły dynamiczne
                        </h6>
                        <button
                            type="button"
                            onClick={() =>
                                updatePricingConfig((config) => ({
                                    ...config,
                                    advanced: {
                                        ...(config.advanced || {}),
                                        dynamicRules: [
                                            ...(config.advanced?.dynamicRules || []),
                                            createDefaultDynamicRule(),
                                        ],
                                    },
                                }))
                            }
                            className="inline-flex items-center gap-2 rounded-lg border border-[#1D5394] px-3 py-2 text-sm font-medium text-[#1D5394] hover:bg-[#EAF1FB]"
                        >
                            <Plus size={14} /> Dodaj regułę
                        </button>
                    </div>

                    {(value.advanced?.dynamicRules || []).map((rule) => (
                        <div
                            key={rule.id}
                            className="grid grid-cols-1 md:grid-cols-6 gap-2 rounded-xl border border-[#E8ECF0] p-3"
                        >
                            <input
                                type="text"
                                value={rule.label?.pl || ''}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            dynamicRules: (config.advanced?.dynamicRules || []).map(
                                                (current) =>
                                                    current.id === rule.id
                                                        ? {
                                                              ...current,
                                                              label: {
                                                                  ...(current.label || {}),
                                                                  pl: e.target.value,
                                                              },
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                placeholder="Nazwa reguły"
                                className="px-3 py-2 border rounded-lg"
                            />
                            <select
                                value={rule.ruleType}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            dynamicRules: (config.advanced?.dynamicRules || []).map(
                                                (current) =>
                                                    current.id === rule.id
                                                        ? {
                                                              ...current,
                                                              ruleType: e.target.value as
                                                                  | 'weekday'
                                                                  | 'weekend'
                                                                  | 'date_range'
                                                                  | 'quantity_threshold',
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                className="px-3 py-2 border rounded-lg"
                            >
                                <option value="weekday">Dni robocze</option>
                                <option value="weekend">Weekend</option>
                                <option value="date_range">Zakres dat</option>
                                <option value="quantity_threshold">Próg ilości</option>
                            </select>
                            <select
                                value={rule.adjustmentType}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            dynamicRules: (config.advanced?.dynamicRules || []).map(
                                                (current) =>
                                                    current.id === rule.id
                                                        ? {
                                                              ...current,
                                                              adjustmentType: e.target.value as
                                                                  | 'percentage'
                                                                  | 'fixed',
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                className="px-3 py-2 border rounded-lg"
                            >
                                <option value="percentage">%</option>
                                <option value="fixed">Kwota</option>
                            </select>
                            <input
                                type="number"
                                value={rule.value}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            dynamicRules: (config.advanced?.dynamicRules || []).map(
                                                (current) =>
                                                    current.id === rule.id
                                                        ? {
                                                              ...current,
                                                              value: Number(e.target.value) || 0,
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                className="px-3 py-2 border rounded-lg"
                            />
                            <select
                                value={rule.applyOn || 'grand_total'}
                                onChange={(e) =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            dynamicRules: (config.advanced?.dynamicRules || []).map(
                                                (current) =>
                                                    current.id === rule.id
                                                        ? {
                                                              ...current,
                                                              applyOn: e.target.value as
                                                                  | 'grand_total'
                                                                  | 'additional',
                                                          }
                                                        : current
                                            ),
                                        },
                                    }))
                                }
                                className="px-3 py-2 border rounded-lg"
                            >
                                <option value="grand_total">Całość</option>
                                <option value="additional">Dodatki</option>
                            </select>
                            <button
                                type="button"
                                onClick={() =>
                                    updatePricingConfig((config) => ({
                                        ...config,
                                        advanced: {
                                            ...(config.advanced || {}),
                                            dynamicRules: (
                                                config.advanced?.dynamicRules || []
                                            ).filter((current) => current.id !== rule.id),
                                        },
                                    }))
                                }
                                className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                            >
                                Usuń
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="space-y-4">
                {value.groups.map((group, groupIndex) => (
                    <div
                        key={group.id}
                        className="rounded-2xl border border-[#D8E2EE] bg-white p-4 space-y-4"
                    >
                        <div className="flex items-start justify-between gap-4">
                            <div className="grid flex-1 grid-cols-1 md:grid-cols-3 gap-3">
                                <input
                                    type="text"
                                    value={group.label.pl || ''}
                                    onChange={(e) =>
                                        updatePricingGroup(group.id, (current) => ({
                                            ...current,
                                            label: {
                                                ...current.label,
                                                pl: e.target.value,
                                            },
                                        }))
                                    }
                                    placeholder="Nazwa grupy (PL)"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                                <input
                                    type="text"
                                    value={group.label.en || ''}
                                    onChange={(e) =>
                                        updatePricingGroup(group.id, (current) => ({
                                            ...current,
                                            label: {
                                                ...current.label,
                                                en: e.target.value,
                                            },
                                        }))
                                    }
                                    placeholder="Group name (EN)"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                                <input
                                    type="text"
                                    value={group.label.de || ''}
                                    onChange={(e) =>
                                        updatePricingGroup(group.id, (current) => ({
                                            ...current,
                                            label: {
                                                ...current.label,
                                                de: e.target.value,
                                            },
                                        }))
                                    }
                                    placeholder="Gruppenname (DE)"
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>

                            {value.groups.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => removePricingGroup(group.id)}
                                    className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                >
                                    Usuń grupę
                                </button>
                            )}
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                            <div>
                                <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                    Klucz grupy
                                </label>
                                <input
                                    type="text"
                                    value={group.key}
                                    onChange={(e) =>
                                        updatePricingGroup(group.id, (current) => ({
                                            ...current,
                                            key: e.target.value,
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                    Typ wyboru
                                </label>
                                <select
                                    value={group.selectionMode}
                                    onChange={(e) =>
                                        updatePricingGroup(group.id, (current) => ({
                                            ...current,
                                            selectionMode: e.target.value as 'single' | 'multiple',
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                >
                                    <option value="multiple">Wiele opcji</option>
                                    <option value="single">Jeden wybór</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                    Kolejność
                                </label>
                                <input
                                    type="number"
                                    value={group.sortOrder || groupIndex}
                                    onChange={(e) =>
                                        updatePricingGroup(group.id, (current) => ({
                                            ...current,
                                            sortOrder: Number(e.target.value) || 0,
                                        }))
                                    }
                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                />
                            </div>
                            <label className="flex items-center gap-2 text-sm text-[#5A6A7E] pt-7">
                                <input
                                    type="checkbox"
                                    checked={group.isCollapsible ?? true}
                                    onChange={(e) =>
                                        updatePricingGroup(group.id, (current) => ({
                                            ...current,
                                            isCollapsible: e.target.checked,
                                        }))
                                    }
                                />
                                Sekcja zwijana
                            </label>
                        </div>

                        <div className="space-y-3">
                            {group.components.map((component) => (
                                <div
                                    key={component.id}
                                    className="rounded-xl border border-[#E8ECF0] bg-[#FBFCFE] p-4 space-y-3"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="grid flex-1 grid-cols-1 md:grid-cols-3 gap-3">
                                            <input
                                                type="text"
                                                value={component.label.pl || ''}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            label: {
                                                                ...current.label,
                                                                pl: e.target.value,
                                                            },
                                                        })
                                                    )
                                                }
                                                placeholder="Nazwa składnika (PL)"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                            <input
                                                type="text"
                                                value={component.label.en || ''}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            label: {
                                                                ...current.label,
                                                                en: e.target.value,
                                                            },
                                                        })
                                                    )
                                                }
                                                placeholder="Component name (EN)"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                            <input
                                                type="text"
                                                value={component.label.de || ''}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            label: {
                                                                ...current.label,
                                                                de: e.target.value,
                                                            },
                                                        })
                                                    )
                                                }
                                                placeholder="Komponentenname (DE)"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                        </div>

                                        {group.components.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removePricingComponent(group.id, component.id)
                                                }
                                                className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                                            >
                                                Usuń
                                            </button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Klucz
                                            </label>
                                            <input
                                                type="text"
                                                value={component.key}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            key: e.target.value,
                                                        })
                                                    )
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Typ
                                            </label>
                                            <select
                                                value={component.type}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            type: e.target
                                                                .value as ProcedurePriceComponent['type'],
                                                        })
                                                    )
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            >
                                                <option value="base">Bazowa</option>
                                                <option value="addon">Dodatek</option>
                                                <option value="anesthesia">Znieczulenie</option>
                                                <option value="accommodation">
                                                    Zakwaterowanie
                                                </option>
                                                <option value="supplementary">Uzupełniająca</option>
                                                <option value="custom">Własna</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Rozliczenie
                                            </label>
                                            <select
                                                value={component.chargeType}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            chargeType: e.target.value as
                                                                | 'included'
                                                                | 'additional',
                                                        })
                                                    )
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            >
                                                <option value="included">W cenie</option>
                                                <option value="additional">Dopłata</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Częstotliwość
                                            </label>
                                            <select
                                                value={component.recurrence}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            recurrence: e.target.value as
                                                                | 'one_time'
                                                                | 'per_day'
                                                                | 'per_unit',
                                                            quantity:
                                                                e.target.value === 'one_time'
                                                                    ? null
                                                                    : current.quantity || {
                                                                          default: 1,
                                                                          min: 0,
                                                                          max: 30,
                                                                          step: 1,
                                                                      },
                                                        })
                                                    )
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            >
                                                <option value="one_time">Jednorazowo</option>
                                                <option value="per_day">Za dzień</option>
                                                <option value="per_unit">Za jednostkę</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Kwota PLN
                                            </label>
                                            <input
                                                type="number"
                                                value={component.amountPln}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            amountPln: Number(e.target.value) || 0,
                                                        })
                                                    )
                                                }
                                                min="0"
                                                step="0.01"
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2 rounded-lg border border-[#E8ECF0] bg-white p-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-xs font-medium text-[#5A6A7E]">
                                                Progi cenowe (tiered pricing)
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            tiers: [
                                                                ...(current.tiers || []),
                                                                {
                                                                    id: buildEditorId('tier'),
                                                                    minQuantity: 1,
                                                                    maxQuantity: undefined,
                                                                    unitAmountPln:
                                                                        current.amountPln,
                                                                },
                                                            ],
                                                        })
                                                    )
                                                }
                                                className="inline-flex items-center gap-1 rounded-md border border-[#1D5394] px-2 py-1 text-xs font-medium text-[#1D5394] hover:bg-[#EAF1FB]"
                                            >
                                                <Plus size={12} /> Dodaj próg
                                            </button>
                                        </div>

                                        {(component.tiers || []).map((tier) => (
                                            <div
                                                key={tier.id}
                                                className="grid grid-cols-1 md:grid-cols-4 gap-2"
                                            >
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={tier.minQuantity}
                                                    onChange={(e) =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                tiers: (current.tiers || []).map(
                                                                    (existingTier) =>
                                                                        existingTier.id === tier.id
                                                                            ? {
                                                                                  ...existingTier,
                                                                                  minQuantity:
                                                                                      Number(
                                                                                          e.target
                                                                                              .value
                                                                                      ) || 1,
                                                                              }
                                                                            : existingTier
                                                                ),
                                                            })
                                                        )
                                                    }
                                                    placeholder="Ilość od"
                                                    className="w-full px-3 py-2 border rounded-lg"
                                                />
                                                <input
                                                    type="number"
                                                    min="1"
                                                    value={tier.maxQuantity ?? ''}
                                                    onChange={(e) =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                tiers: (current.tiers || []).map(
                                                                    (existingTier) =>
                                                                        existingTier.id === tier.id
                                                                            ? {
                                                                                  ...existingTier,
                                                                                  maxQuantity: e
                                                                                      .target.value
                                                                                      ? Number(
                                                                                            e.target
                                                                                                .value
                                                                                        )
                                                                                      : undefined,
                                                                              }
                                                                            : existingTier
                                                                ),
                                                            })
                                                        )
                                                    }
                                                    placeholder="Ilość do (opcjonalnie)"
                                                    className="w-full px-3 py-2 border rounded-lg"
                                                />
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={tier.unitAmountPln}
                                                    onChange={(e) =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                tiers: (current.tiers || []).map(
                                                                    (existingTier) =>
                                                                        existingTier.id === tier.id
                                                                            ? {
                                                                                  ...existingTier,
                                                                                  unitAmountPln:
                                                                                      Number(
                                                                                          e.target
                                                                                              .value
                                                                                      ) || 0,
                                                                              }
                                                                            : existingTier
                                                                ),
                                                            })
                                                        )
                                                    }
                                                    placeholder="Cena jednostkowa PLN"
                                                    className="w-full px-3 py-2 border rounded-lg"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                tiers: (current.tiers || []).filter(
                                                                    (existingTier) =>
                                                                        existingTier.id !== tier.id
                                                                ),
                                                            })
                                                        )
                                                    }
                                                    className="rounded-lg border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                                                >
                                                    Usuń próg
                                                </button>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                        <label className="flex items-center gap-2 text-sm text-[#5A6A7E] pt-7">
                                            <input
                                                type="checkbox"
                                                checked={component.defaultSelected || false}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            defaultSelected: e.target.checked,
                                                        })
                                                    )
                                                }
                                            />
                                            Domyślnie zaznaczone
                                        </label>
                                        <label className="flex items-center gap-2 text-sm text-[#5A6A7E] pt-7">
                                            <input
                                                type="checkbox"
                                                checked={component.required || false}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            required: e.target.checked,
                                                        })
                                                    )
                                                }
                                            />
                                            Wymagane
                                        </label>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Ważne od
                                            </label>
                                            <input
                                                type="date"
                                                value={component.validity?.validFrom || ''}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            validity: {
                                                                ...(current.validity || {}),
                                                                validFrom: e.target.value || null,
                                                            },
                                                        })
                                                    )
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                Ważne do
                                            </label>
                                            <input
                                                type="date"
                                                value={component.validity?.validUntil || ''}
                                                onChange={(e) =>
                                                    updatePricingComponent(
                                                        group.id,
                                                        component.id,
                                                        (current) => ({
                                                            ...current,
                                                            validity: {
                                                                ...(current.validity || {}),
                                                                validUntil: e.target.value || null,
                                                            },
                                                        })
                                                    )
                                                }
                                                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                            />
                                        </div>
                                    </div>

                                    {component.recurrence !== 'one_time' && (
                                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                            <div>
                                                <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                    Domyślna ilość
                                                </label>
                                                <input
                                                    type="number"
                                                    value={component.quantity?.default ?? 1}
                                                    onChange={(e) =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                quantity: {
                                                                    ...(current.quantity || {}),
                                                                    default:
                                                                        Number(e.target.value) || 0,
                                                                },
                                                            })
                                                        )
                                                    }
                                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                    Minimum
                                                </label>
                                                <input
                                                    type="number"
                                                    value={component.quantity?.min ?? 0}
                                                    onChange={(e) =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                quantity: {
                                                                    ...(current.quantity || {}),
                                                                    min:
                                                                        Number(e.target.value) || 0,
                                                                },
                                                            })
                                                        )
                                                    }
                                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                    Maksimum
                                                </label>
                                                <input
                                                    type="number"
                                                    value={component.quantity?.max ?? 30}
                                                    onChange={(e) =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                quantity: {
                                                                    ...(current.quantity || {}),
                                                                    max:
                                                                        Number(e.target.value) || 0,
                                                                },
                                                            })
                                                        )
                                                    }
                                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-[#5A6A7E] mb-1">
                                                    Etykieta ilości (PL)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={component.billingUnitLabel?.pl || ''}
                                                    onChange={(e) =>
                                                        updatePricingComponent(
                                                            group.id,
                                                            component.id,
                                                            (current) => ({
                                                                ...current,
                                                                billingUnitLabel: {
                                                                    ...(current.billingUnitLabel ||
                                                                        {}),
                                                                    pl: e.target.value,
                                                                },
                                                            })
                                                        )
                                                    }
                                                    placeholder="np. Liczba dodatkowych dób"
                                                    className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-[#1D5394] focus:border-transparent"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="button"
                                onClick={() => addPricingComponent(group.id)}
                                className="inline-flex items-center gap-2 rounded-lg border border-[#1D5394] px-3 py-2 text-sm font-medium text-[#1D5394] hover:bg-[#EAF1FB]"
                            >
                                <Plus size={16} /> Dodaj składnik
                            </button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
