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

function normalizeSimplifiedPricingConfig(config: ProcedurePricingConfig): ProcedurePricingConfig {
    const existingGroup = config.groups[0];
    const fallbackGroup: ProcedurePriceGroup = {
        id: 'base-group',
        key: 'base-group',
        label: createLocalizedText('Cena podstawowa', 'Base price', 'Grundpreis'),
        selectionMode: 'multiple',
        isCollapsible: false,
        sortOrder: 0,
        components: [createBasePricingComponent(0)],
    };

    const group = existingGroup
        ? {
              ...existingGroup,
              id: 'base-group',
              key: 'base-group',
              label: existingGroup.label || fallbackGroup.label,
              selectionMode: 'multiple' as const,
              isCollapsible: false,
              sortOrder: 0,
              components:
                  Array.isArray(existingGroup.components) && existingGroup.components.length > 0
                      ? existingGroup.components
                      : fallbackGroup.components,
          }
        : fallbackGroup;

    return {
        ...config,
        advanced: config.advanced
            ? {
                  ...config.advanced,
                  promotions: [],
                  dynamicRules: [],
              }
            : config.advanced,
        groups: [group],
    };
}

export function createDefaultPricingConfig(
    price: number,
    priceText: string
): ProcedurePricingConfig {
    return normalizeSimplifiedPricingConfig({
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
        ],
    });
}

export function syncBasePricingConfig(
    config: ProcedurePricingConfig,
    price: number,
    priceText: string
): ProcedurePricingConfig {
    const normalized = normalizeSimplifiedPricingConfig(config);

    return {
        ...normalized,
        notes: priceText ? { ...(normalized.notes || {}), pl: priceText } : normalized.notes,
        groups: normalized.groups.map((group) => ({
            ...group,
            components: group.components.map((component) =>
                component.type === 'base'
                    ? {
                          ...component,
                          amountPln: price,
                      }
                    : component
            ),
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
    void value;
    void onChange;

    return null;
}
