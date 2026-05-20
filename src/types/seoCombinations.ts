export type BaseDimension = 'location' | 'procedure' | 'doctor';

export interface EntityOption {
    id: number;
    name: string;
    slug: string;
    type: BaseDimension;
}

export interface CombinationConfig {
    baseDimension: BaseDimension;
    selectedEntities: number[];
    addProcedures: boolean;
    addLocations: boolean;
    addDoctors: boolean;
}

export interface SeoCombination {
    location?: EntityOption;
    procedure?: EntityOption;
    doctor?: EntityOption;
    titleTemplate: string;
    descriptionTemplate: string;
    canonicalUrl: string;
}

export interface CombinationPreview {
    totalCombinations: number;
    examples: SeoCombination[];
    warnings: string[];
    performanceThreshold: {
        warning: number;
        critical: number;
    };
}
