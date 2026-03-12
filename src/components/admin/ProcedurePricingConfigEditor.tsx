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

export function createDefaultPricingConfig(
    price: number,
    priceText: string
): ProcedurePricingConfig {
    return {
        version: 1,
        baseCurrency: 'PLN',
        displayMode: 'from',
        notes: priceText ? createLocalizedText(priceText, '', '') : undefined,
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
                                                <option value="accommodation">Zakwaterowanie</option>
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
                                                                        Number(e.target.value) ||
                                                                        0,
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
                                                                        Number(e.target.value) ||
                                                                        0,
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
                                                                        Number(e.target.value) ||
                                                                        0,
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
