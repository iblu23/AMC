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
    /** Subset of linked procedures when addProcedures is enabled (non-base axis). */
    selectedProcedures: number[];
    /** Subset of linked doctors when addDoctors is enabled (non-base axis). */
    selectedDoctors: number[];
    /** Subset of linked locations when addLocations is enabled (non-base axis). */
    selectedLocations: number[];
    /**
     * Legacy parity: allow every selected procedure × location pair without relationship edges.
     * Only applies when both procedures and locations are in the combination set.
     */
    allowFullCrossProduct?: boolean;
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
