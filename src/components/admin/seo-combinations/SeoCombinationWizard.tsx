'use client';

import { useState, useCallback, useEffect } from 'react';
import {
    X,
    ChevronLeft,
    ChevronRight,
    MapPin,
    Stethoscope,
    User,
    AlertTriangle,
    CheckCircle,
    Loader2,
    Sparkles,
    Settings,
} from 'lucide-react';
import type {
    BaseDimension,
    EntityOption,
    CombinationConfig,
    CombinationPreview,
} from '@/types/seoCombinations';
import { useAdminApi } from '@/hooks/useAdminApi';

interface SeoCombinationWizardProps {
    isOpen: boolean;
    onClose: () => void;
    onComplete: (report: any) => void;
}

type WizardStep = 'base' | 'select' | 'combine' | 'review' | 'generating';

const DIMENSION_CONFIG = {
    location: {
        icon: MapPin,
        label: 'Location',
        color: 'text-blue-600',
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
    },
    procedure: {
        icon: Stethoscope,
        label: 'Procedure',
        color: 'text-purple-600',
        bgColor: 'bg-purple-50',
        borderColor: 'border-purple-200',
    },
    doctor: {
        icon: User,
        label: 'Doctor',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
        borderColor: 'border-orange-200',
    },
} as const;

const SeoCombinationWizard: React.FC<SeoCombinationWizardProps> = ({
    isOpen,
    onClose,
    onComplete,
}) => {
    const adminApi = useAdminApi();
    const [currentStep, setCurrentStep] = useState<WizardStep>('base');
    const [config, setConfig] = useState<Partial<CombinationConfig>>({
        baseDimension: undefined,
        selectedEntities: [],
        addProcedures: false,
        addLocations: false,
        addDoctors: false,
        selectedProcedures: [],
        selectedDoctors: [],
        selectedLocations: [],
        allowFullCrossProduct: false,
    });
    const [availableEntities, setAvailableEntities] = useState<
        Record<BaseDimension, EntityOption[]>
    >({
        location: [],
        procedure: [],
        doctor: [],
    });
    const [preview, setPreview] = useState<CombinationPreview | null>(null);
    const [loading, setLoading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [generationReport, setGenerationReport] = useState<any>(null);

    const fetchEntities = useCallback(
        async (
            type: BaseDimension,
            baseDimension?: BaseDimension,
            selectedBaseIds?: number[]
        ): Promise<EntityOption[]> => {
            setLoading(true);
            try {
                const entities = await adminApi.getEntities(
                    type,
                    baseDimension,
                    selectedBaseIds
                );

                setAvailableEntities((prev) => ({ ...prev, [type]: entities }));
                return entities;
            } catch (error) {
                console.error('Error fetching entities:', error);
                return [];
            } finally {
                setLoading(false);
            }
        },
        [adminApi]
    );

    const handleBaseDimensionSelect = async (dimension: BaseDimension) => {
        setConfig((prev) => ({ ...prev, baseDimension: dimension }));
        await fetchEntities(dimension);
        setCurrentStep('select');
    };

    const handleEntitySelection = (entityIds: number[]) => {
        setConfig((prev) => ({ ...prev, selectedEntities: entityIds }));
        setCurrentStep('combine');
    };

    const handleConfigChange = (patch: Partial<CombinationConfig>) => {
        setConfig((prev) => ({ ...prev, ...patch }));
    };

    const handlePreviewContinue = async () => {
        if (!config.baseDimension) return;

        const updatedConfig = config as CombinationConfig;
        if (
            !updatedConfig.addProcedures &&
            !updatedConfig.addLocations &&
            !updatedConfig.addDoctors
        ) {
            return;
        }

        const includesProcedure =
            updatedConfig.baseDimension === 'procedure' || updatedConfig.addProcedures;
        if (!includesProcedure) {
            return;
        }

        if (
            updatedConfig.addProcedures &&
            updatedConfig.baseDimension !== 'procedure' &&
            updatedConfig.selectedProcedures.length === 0 &&
            !updatedConfig.allowFullCrossProduct
        ) {
            return;
        }

        if (
            updatedConfig.addDoctors &&
            updatedConfig.baseDimension !== 'doctor' &&
            updatedConfig.selectedDoctors.length === 0
        ) {
            return;
        }

        if (
            updatedConfig.addLocations &&
            updatedConfig.baseDimension !== 'location' &&
            updatedConfig.selectedLocations.length === 0
        ) {
            return;
        }

        setLoading(true);
        try {
            const previewData = await adminApi.previewCombinations(updatedConfig);
            setPreview(previewData);
            setCurrentStep('review');
        } catch (error) {
            console.error('Error generating preview:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleGenerate = async () => {
        if (!config.baseDimension) return;

        setGenerating(true);
        setCurrentStep('generating');

        try {
            const report = await adminApi.generateCombinations(config as CombinationConfig);
            setGenerationReport(report);
            onComplete(report);
            setTimeout(() => {
                onClose();
                resetWizard();
            }, 2000);
        } catch (error) {
            console.error('Error generating combinations:', error);
            setCurrentStep('review');
        } finally {
            setGenerating(false);
        }
    };

    const resetWizard = () => {
        setCurrentStep('base');
        setConfig({
            baseDimension: undefined,
            selectedEntities: [],
            addProcedures: false,
            addLocations: false,
            addDoctors: false,
            selectedProcedures: [],
            selectedDoctors: [],
            selectedLocations: [],
            allowFullCrossProduct: false,
        });
        setPreview(null);
        setGenerationReport(null);
    };

    const handleClose = () => {
        if (generating) return; // Don't allow closing during generation
        onClose();
        resetWizard();
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto">
            <div className="flex min-h-screen items-center justify-center p-4">
                <div className="fixed inset-0 bg-black/50" onClick={handleClose} />

                <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl">
                    {/* Header */}
                    <div className="flex items-center justify-between p-6 border-b border-gray-200">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900">Generate SEO Pages</h2>
                            <p className="text-sm text-gray-600 mt-1">
                                Create dynamic combinations of locations, procedures, and doctors
                            </p>
                        </div>
                        <button
                            onClick={handleClose}
                            disabled={generating}
                            className="p-2 rounded-lg hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Progress Steps */}
                    <div className="px-6 py-4 border-b border-gray-200">
                        <div className="flex items-center justify-between">
                            {[
                                { step: 'base' as WizardStep, label: 'Base' },
                                { step: 'select' as WizardStep, label: 'Select' },
                                { step: 'combine' as WizardStep, label: 'Combine' },
                                { step: 'review' as WizardStep, label: 'Review' },
                                { step: 'generating' as WizardStep, label: 'Generate' },
                            ].map(({ step, label }, index) => {
                                const isActive = currentStep === step;
                                const isCompleted =
                                    ['review', 'generating'].includes(currentStep) &&
                                    ['base', 'select', 'combine'].includes(step);
                                const isUpcoming =
                                    index >
                                    ['base', 'select', 'combine', 'review', 'generating'].indexOf(
                                        currentStep
                                    );

                                return (
                                    <div key={step} className="flex items-center">
                                        <div
                                            className={`
                                            w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                                            ${
                                                isActive
                                                    ? 'bg-blue-600 text-white'
                                                    : isCompleted
                                                      ? 'bg-green-600 text-white'
                                                      : isUpcoming
                                                        ? 'bg-gray-200 text-gray-500'
                                                        : 'bg-gray-200 text-gray-500'
                                            }
                                        `}
                                        >
                                            {isCompleted ? (
                                                <CheckCircle className="w-4 h-4" />
                                            ) : (
                                                index + 1
                                            )}
                                        </div>
                                        <span
                                            className={`ml-2 text-sm font-medium ${
                                                isActive
                                                    ? 'text-blue-600'
                                                    : isCompleted
                                                      ? 'text-green-600'
                                                      : isUpcoming
                                                        ? 'text-gray-500'
                                                        : 'text-gray-500'
                                            }`}
                                        >
                                            {label}
                                        </span>
                                        {index < 4 && (
                                            <div
                                                className={`w-8 h-0.5 mx-2 ${
                                                    isCompleted ? 'bg-green-600' : 'bg-gray-200'
                                                }`}
                                            />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                        {currentStep === 'base' && (
                            <BaseDimensionStep
                                onSelect={handleBaseDimensionSelect}
                                loading={loading}
                            />
                        )}

                        {currentStep === 'select' && config.baseDimension && (
                            <EntitySelectionStep
                                dimension={config.baseDimension}
                                entities={availableEntities[config.baseDimension]}
                                selectedIds={config.selectedEntities || []}
                                onSelection={handleEntitySelection}
                                loading={loading}
                            />
                        )}

                        {currentStep === 'combine' && config.baseDimension && (
                            <CombinationStep
                                config={config as CombinationConfig}
                                availableEntities={availableEntities}
                                onConfigChange={handleConfigChange}
                                onPreviewContinue={handlePreviewContinue}
                                onFetchEntities={fetchEntities}
                                loading={loading}
                            />
                        )}

                        {currentStep === 'review' && preview && (
                            <ReviewStep
                                preview={preview}
                                config={config as CombinationConfig}
                                onGenerate={handleGenerate}
                                onBack={() => setCurrentStep('combine')}
                                loading={loading}
                            />
                        )}

                        {currentStep === 'generating' && (
                            <GeneratingStep
                                report={generationReport}
                                isComplete={!!generationReport}
                            />
                        )}
                    </div>

                    {/* Navigation */}
                    {currentStep !== 'base' && currentStep !== 'generating' && (
                        <div className="flex justify-between p-6 border-t border-gray-200">
                            <button
                                onClick={() => {
                                    if (currentStep === 'select') setCurrentStep('base');
                                    else if (currentStep === 'combine') setCurrentStep('select');
                                    else if (currentStep === 'review') setCurrentStep('combine');
                                }}
                                disabled={loading}
                                className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50"
                            >
                                <ChevronLeft className="w-4 h-4" />
                                Back
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

// Step Components
function BaseDimensionStep({
    onSelect,
    loading,
}: {
    onSelect: (dim: BaseDimension) => void;
    loading: boolean;
}) {
    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Select Base Dimension</h3>
                <p className="text-sm text-gray-600">
                    Choose the primary dimension to start building your SEO combinations.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {(Object.keys(DIMENSION_CONFIG) as BaseDimension[]).map((dimension) => {
                    const config = DIMENSION_CONFIG[dimension];
                    const Icon = config.icon;

                    return (
                        <button
                            key={dimension}
                            onClick={() => onSelect(dimension)}
                            disabled={loading}
                            className={`
                                p-6 rounded-xl border-2 transition-all
                                ${config.borderColor} ${config.bgColor}
                                hover:shadow-lg hover:scale-105
                                disabled:opacity-50 disabled:cursor-not-allowed
                            `}
                        >
                            <div className="flex flex-col items-center space-y-3">
                                <div className={`p-3 rounded-full ${config.bgColor}`}>
                                    <Icon className={`w-6 h-6 ${config.color}`} />
                                </div>
                                <div className="text-center">
                                    <h4 className="font-semibold text-gray-900">{config.label}</h4>
                                    <p className="text-xs text-gray-600 mt-1">
                                        {dimension === 'location' &&
                                            'Build around specific locations'}
                                        {dimension === 'procedure' &&
                                            'Build around medical procedures'}
                                        {dimension === 'doctor' &&
                                            'Build around specialist doctors'}
                                    </p>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

function EntitySelectionStep({
    dimension,
    entities,
    selectedIds,
    onSelection,
    loading,
}: {
    dimension: BaseDimension;
    entities: EntityOption[];
    selectedIds: number[];
    onSelection: (ids: number[]) => void;
    loading: boolean;
}) {
    const [searchTerm, setSearchTerm] = useState('');
    const [localSelectedIds, setLocalSelectedIds] = useState<number[]>(selectedIds);
    const config = DIMENSION_CONFIG[dimension];
    const Icon = config.icon;

    useEffect(() => {
        setLocalSelectedIds(selectedIds);
    }, [selectedIds]);

    const filteredEntities = entities.filter(
        (entity) =>
            entity.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            entity.slug.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const toggleEntity = (id: number) => {
        setLocalSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((selectedId) => selectedId !== id) : [...prev, id]
        );
    };

    const toggleAll = () => {
        if (localSelectedIds.length === filteredEntities.length) {
            setLocalSelectedIds([]);
        } else {
            setLocalSelectedIds(filteredEntities.map((e) => e.id));
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Select {config.label}s</h3>
                <p className="text-sm text-gray-600">
                    Choose the {dimension.toLowerCase()}s to include in your SEO combinations.
                </p>
            </div>

            {/* Search */}
            <div>
                <input
                    type="text"
                    placeholder={`Search ${config.label.toLowerCase()}s...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
            </div>

            {/* Select All */}
            <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">
                    {localSelectedIds.length} of {filteredEntities.length} selected
                </span>
                <button
                    onClick={toggleAll}
                    disabled={loading}
                    className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
                >
                    {localSelectedIds.length === filteredEntities.length
                        ? 'Deselect All'
                        : 'Select All'}
                </button>
            </div>

            {/* Entity List */}
            <div className="max-h-96 overflow-y-auto space-y-2 border border-gray-200 rounded-lg p-4">
                {filteredEntities.map((entity) => (
                    <label
                        key={entity.id}
                        className="flex items-center p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
                    >
                        <input
                            type="checkbox"
                            checked={localSelectedIds.includes(entity.id)}
                            onChange={() => toggleEntity(entity.id)}
                            disabled={loading}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <div className="ml-3 flex-1">
                            <div className="font-medium text-gray-900">{entity.name}</div>
                            <div className="text-sm text-gray-500">/{entity.slug}</div>
                        </div>
                    </label>
                ))}
            </div>

            {/* Continue Button */}
            <div className="flex justify-end">
                <button
                    onClick={() => onSelection(localSelectedIds)}
                    disabled={localSelectedIds.length === 0 || loading}
                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Continue
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

function CombinationStep({
    config,
    availableEntities,
    onConfigChange,
    onPreviewContinue,
    onFetchEntities,
    loading,
}: {
    config: CombinationConfig;
    availableEntities: Record<BaseDimension, EntityOption[]>;
    onConfigChange: (patch: Partial<CombinationConfig>) => void;
    onPreviewContinue: () => void;
    onFetchEntities: (
        type: BaseDimension,
        baseDimension?: BaseDimension,
        selectedBaseIds?: number[]
    ) => Promise<EntityOption[]>;
    loading: boolean;
}) {
    const baseConfig = DIMENSION_CONFIG[config.baseDimension];
    const selectedBaseEntities = availableEntities[config.baseDimension].filter((e) =>
        config.selectedEntities.includes(e.id)
    );

    const typeByToggle = {
        addProcedures: 'procedure',
        addLocations: 'location',
        addDoctors: 'doctor',
    } as const satisfies Record<
        'addProcedures' | 'addLocations' | 'addDoctors',
        BaseDimension
    >;

    const selectionKeyByToggle = {
        addProcedures: 'selectedProcedures',
        addLocations: 'selectedLocations',
        addDoctors: 'selectedDoctors',
    } as const satisfies Record<
        'addProcedures' | 'addLocations' | 'addDoctors',
        keyof Pick<CombinationConfig, 'selectedProcedures' | 'selectedLocations' | 'selectedDoctors'>
    >;

    const handleToggle = async (dimension: 'addProcedures' | 'addLocations' | 'addDoctors') => {
        const enabling = !config[dimension];
        const selectionKey = selectionKeyByToggle[dimension];

        if (!enabling) {
            onConfigChange({
                [dimension]: false,
                [selectionKey]: [],
            });
            return;
        }

        onConfigChange({ [dimension]: true });

        const entities = await onFetchEntities(
            typeByToggle[dimension],
            config.baseDimension,
            config.selectedEntities
        );

        onConfigChange({
            [dimension]: true,
            [selectionKey]: entities.map((entity) => entity.id),
        });
    };

    const handleSelectionChange = (
        dimension: 'addProcedures' | 'addLocations' | 'addDoctors',
        selectedIds: number[]
    ) => {
        onConfigChange({ [selectionKeyByToggle[dimension]]: selectedIds });
    };

    const dimensionAvailability = (
        dimension: keyof typeof typeByToggle
    ): { enabled: boolean; count: number; selectedCount: number } => {
        const type = typeByToggle[dimension];
        const selectionKey = selectionKeyByToggle[dimension];
        const enabled = config[dimension];
        const count = enabled ? availableEntities[type].length : 0;
        const selectedCount = enabled ? config[selectionKey].length : 0;
        return { enabled, count, selectedCount };
    };

    const includesProcedure = config.baseDimension === 'procedure' || config.addProcedures;

    const canUseFullCrossProduct =
        (config.baseDimension === 'location' && config.addProcedures) ||
        (config.baseDimension === 'procedure' && config.addLocations);

    const canContinue =
        includesProcedure &&
        (config.addProcedures || config.addLocations || config.addDoctors) &&
        (!config.addProcedures ||
            config.baseDimension === 'procedure' ||
            config.selectedProcedures.length > 0 ||
            config.allowFullCrossProduct) &&
        (!config.addDoctors ||
            config.baseDimension === 'doctor' ||
            config.selectedDoctors.length > 0) &&
        (!config.addLocations ||
            config.baseDimension === 'location' ||
            config.selectedLocations.length > 0);

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Expand Combinations</h3>
                <p className="text-sm text-gray-600">
                    Choose additional dimensions to combine with your selected{' '}
                    {baseConfig.label.toLowerCase()}s, then pick the specific doctors and
                    procedures to include.
                </p>
                {!includesProcedure ? (
                    <p className="text-sm text-amber-800 mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                        Local SEO intersection pages require a procedure. Enable{' '}
                        <span className="font-medium">Add Procedures</span> or restart with
                        procedure as the base dimension.
                    </p>
                ) : null}
            </div>

            {canUseFullCrossProduct ? (
                <label className="flex items-start gap-3 p-4 border border-amber-200 rounded-lg bg-amber-50/80 cursor-pointer">
                    <input
                        type="checkbox"
                        checked={Boolean(config.allowFullCrossProduct)}
                        onChange={(event) =>
                            onConfigChange({ allowFullCrossProduct: event.target.checked })
                        }
                        disabled={loading}
                        className="mt-1 w-4 h-4 text-amber-700 border-amber-300 rounded focus:ring-amber-500"
                    />
                    <div>
                        <span className="font-medium text-amber-950">
                            Full cross-product (legacy parity)
                        </span>
                        <p className="text-sm text-amber-900 mt-1">
                            Generate every selected procedure × location pair even without staff or
                            content-location links. Matches Legacy Generate All behaviour; review
                            page volume before confirming.
                        </p>
                    </div>
                </label>
            ) : null}

            {/* Selected Base Entities */}
            <div
                className={`p-4 rounded-lg ${baseConfig.bgColor} ${baseConfig.borderColor} border`}
            >
                <h4 className="font-medium text-gray-900 mb-2">Selected {baseConfig.label}s:</h4>
                <div className="flex flex-wrap gap-2">
                    {selectedBaseEntities.map((entity) => (
                        <span
                            key={entity.id}
                            className={`px-3 py-1 rounded-full text-sm ${baseConfig.bgColor} ${baseConfig.color} border ${baseConfig.borderColor}`}
                        >
                            {entity.name}
                        </span>
                    ))}
                </div>
            </div>

            {/* Combination Options */}
            <div className="space-y-4">
                {config.baseDimension !== 'procedure' && (
                    <div className="space-y-3">
                        <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={config.addProcedures}
                                onChange={() => handleToggle('addProcedures')}
                                disabled={loading}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <div className="ml-3 flex-1">
                                <div className="flex items-center gap-2">
                                    <Stethoscope className="w-5 h-5 text-purple-600" />
                                    <span className="font-medium text-gray-900">Add Procedures</span>
                                </div>
                                <p className="text-sm text-gray-600 mt-1">
                                    Include selected medical procedures in combinations
                                </p>
                                {config.addProcedures ? (
                                    <p
                                        className={`text-xs mt-1 ${
                                            dimensionAvailability('addProcedures').count === 0
                                                ? 'text-amber-700'
                                                : 'text-gray-500'
                                        }`}
                                    >
                                        {dimensionAvailability('addProcedures').selectedCount} of{' '}
                                        {dimensionAvailability('addProcedures').count} linked
                                        procedure
                                        {dimensionAvailability('addProcedures').count === 1
                                            ? ''
                                            : 's'}{' '}
                                        selected
                                        {dimensionAvailability('addProcedures').count === 0
                                            ? ' — link staff in Staff / Procedures, enable full cross-product below, or use Legacy Generate All.'
                                            : ''}
                                    </p>
                                ) : null}
                            </div>
                        </label>

                        {config.addProcedures ? (
                            <DimensionEntityPicker
                                dimension="procedure"
                                entities={availableEntities.procedure}
                                selectedIds={config.selectedProcedures}
                                onSelectionChange={(ids) =>
                                    handleSelectionChange('addProcedures', ids)
                                }
                                loading={loading}
                            />
                        ) : null}
                    </div>
                )}

                {config.baseDimension !== 'location' && (
                    <div className="space-y-3">
                        <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={config.addLocations}
                                onChange={() => handleToggle('addLocations')}
                                disabled={loading}
                                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <div className="ml-3 flex-1">
                                <div className="flex items-center gap-2">
                                    <MapPin className="w-5 h-5 text-blue-600" />
                                    <span className="font-medium text-gray-900">Add Locations</span>
                                </div>
                                <p className="text-sm text-gray-600 mt-1">
                                    Include selected geographic locations in combinations
                                </p>
                                {config.addLocations ? (
                                    <p className="text-xs text-gray-500 mt-1">
                                        {dimensionAvailability('addLocations').selectedCount} of{' '}
                                        {dimensionAvailability('addLocations').count} linked location
                                        {dimensionAvailability('addLocations').count === 1
                                            ? ''
                                            : 's'}{' '}
                                        selected
                                    </p>
                                ) : null}
                            </div>
                        </label>

                        {config.addLocations ? (
                            <DimensionEntityPicker
                                dimension="location"
                                entities={availableEntities.location}
                                selectedIds={config.selectedLocations}
                                onSelectionChange={(ids) =>
                                    handleSelectionChange('addLocations', ids)
                                }
                                loading={loading}
                            />
                        ) : null}
                    </div>
                )}

                {config.baseDimension !== 'doctor' && (
                    <div className="space-y-3">
                        <label className="flex items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={config.addDoctors}
                                onChange={() => handleToggle('addDoctors')}
                                disabled={loading}
                                className="w-4 h-4 text-green-600 border-gray-300 rounded focus:ring-green-500"
                            />
                            <div className="ml-3 flex-1">
                                <div className="flex items-center gap-2">
                                    <User className="w-5 h-5 text-green-600" />
                                    <span className="font-medium text-gray-900">Add Doctors</span>
                                </div>
                                <p className="text-sm text-gray-600 mt-1">
                                    Include selected specialist doctors in combinations
                                </p>
                                {config.addDoctors ? (
                                    <p
                                        className={`text-xs mt-1 ${
                                            dimensionAvailability('addDoctors').count === 0
                                                ? 'text-amber-700'
                                                : 'text-gray-500'
                                        }`}
                                    >
                                        {dimensionAvailability('addDoctors').selectedCount} of{' '}
                                        {dimensionAvailability('addDoctors').count} linked doctor
                                        {dimensionAvailability('addDoctors').count === 1
                                            ? ''
                                            : 's'}{' '}
                                        selected
                                        {dimensionAvailability('addDoctors').count === 0
                                            ? ' — link doctors to the selected locations in Staff settings or Local SEO.'
                                            : ''}
                                    </p>
                                ) : null}
                            </div>
                        </label>

                        {config.addDoctors ? (
                            <DimensionEntityPicker
                                dimension="doctor"
                                entities={availableEntities.doctor}
                                selectedIds={config.selectedDoctors}
                                onSelectionChange={(ids) =>
                                    handleSelectionChange('addDoctors', ids)
                                }
                                loading={loading}
                            />
                        ) : null}
                    </div>
                )}
            </div>

            {/* Continue Button */}
            <div className="flex justify-end">
                <button
                    onClick={onPreviewContinue}
                    disabled={!canContinue || loading}
                    className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Preview Combinations
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

function DimensionEntityPicker({
    dimension,
    entities,
    selectedIds,
    onSelectionChange,
    loading,
}: {
    dimension: BaseDimension;
    entities: EntityOption[];
    selectedIds: number[];
    onSelectionChange: (ids: number[]) => void;
    loading: boolean;
}) {
    const [searchTerm, setSearchTerm] = useState('');
    const config = DIMENSION_CONFIG[dimension];

    const filteredEntities = entities.filter(
        (entity) =>
            entity.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            entity.slug.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const toggleEntity = (id: number) => {
        onSelectionChange(
            selectedIds.includes(id)
                ? selectedIds.filter((selectedId) => selectedId !== id)
                : [...selectedIds, id]
        );
    };

    const toggleAll = () => {
        if (selectedIds.length === filteredEntities.length) {
            onSelectionChange([]);
        } else {
            onSelectionChange(filteredEntities.map((entity) => entity.id));
        }
    };

    if (entities.length === 0) {
        return (
            <div className="ml-4 rounded-lg border border-dashed border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600">
                No linked {config.label.toLowerCase()}s available for the current selection.
            </div>
        );
    }

    return (
        <div className="ml-4 space-y-3 rounded-lg border border-gray-200 bg-gray-50/70 p-4">
            <div className="flex items-center justify-between gap-3">
                <div>
                    <h5 className="text-sm font-medium text-gray-900">
                        Select {config.label}s to combine
                    </h5>
                    <p className="text-xs text-gray-600 mt-0.5">
                        Only checked {config.label.toLowerCase()}s will be included in page
                        generation.
                    </p>
                </div>
                <span className="text-xs text-gray-500 whitespace-nowrap">
                    {selectedIds.length} of {filteredEntities.length} selected
                </span>
            </div>

            <input
                type="text"
                placeholder={`Search ${config.label.toLowerCase()}s...`}
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={toggleAll}
                    disabled={loading || filteredEntities.length === 0}
                    className="text-xs text-blue-600 hover:text-blue-800 disabled:opacity-50"
                >
                    {selectedIds.length === filteredEntities.length ? 'Deselect All' : 'Select All'}
                </button>
            </div>

            <div className="max-h-48 overflow-y-auto space-y-1 border border-gray-200 rounded-lg bg-white p-2">
                {filteredEntities.map((entity) => (
                    <label
                        key={entity.id}
                        className="flex items-center p-2 rounded-md hover:bg-gray-50 cursor-pointer"
                    >
                        <input
                            type="checkbox"
                            checked={selectedIds.includes(entity.id)}
                            onChange={() => toggleEntity(entity.id)}
                            disabled={loading}
                            className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <div className="ml-3 flex-1 min-w-0">
                            <div className="text-sm font-medium text-gray-900 truncate">
                                {entity.name}
                            </div>
                            <div className="text-xs text-gray-500 truncate">/{entity.slug}</div>
                        </div>
                    </label>
                ))}
            </div>
        </div>
    );
}

function ReviewStep({
    preview,
    config,
    onGenerate,
    onBack,
    loading,
}: {
    preview: CombinationPreview;
    config: CombinationConfig;
    onGenerate: () => void;
    onBack: () => void;
    loading: boolean;
}) {
    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Review & Generate</h3>
                <p className="text-sm text-gray-600">
                    Review the combination preview and generate your SEO pages.
                </p>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                        {preview.totalCombinations.toLocaleString()}
                    </div>
                    <div className="text-sm text-blue-800">Total Pages</div>
                </div>
                <div className="p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                        {preview.examples.length}
                    </div>
                    <div className="text-sm text-green-800">Examples</div>
                </div>
                <div className="p-4 bg-purple-50 rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">
                        {Object.values(config).filter(Boolean).length}
                    </div>
                    <div className="text-sm text-purple-800">Dimensions</div>
                </div>
            </div>

            {/* Warnings */}
            {preview.warnings.length > 0 && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <div className="flex items-start gap-3">
                        <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5" />
                        <div>
                            <h4 className="font-medium text-yellow-800">Performance Warning</h4>
                            <ul className="mt-2 space-y-1">
                                {preview.warnings.map((warning, index) => (
                                    <li key={index} className="text-sm text-yellow-700">
                                        • {warning}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {/* Examples */}
            {preview.examples.length > 0 && (
                <div>
                    <h4 className="font-medium text-gray-900 mb-3">Example Pages:</h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                        {preview.examples.map((example, index) => (
                            <div key={index} className="p-3 bg-gray-50 rounded-lg">
                                <div className="font-medium text-gray-900">
                                    {example.titleTemplate}
                                </div>
                                <div className="text-sm text-gray-600 mt-1">
                                    {example.canonicalUrl}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Actions */}
            <div className="flex justify-between">
                <button
                    onClick={onBack}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-800 disabled:opacity-50"
                >
                    <ChevronLeft className="w-4 h-4" />
                    Back
                </button>
                <button
                    onClick={onGenerate}
                    disabled={loading}
                    className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Sparkles className="w-4 h-4" />
                    Generate {preview.totalCombinations.toLocaleString()} Pages
                </button>
            </div>
        </div>
    );
}

function GeneratingStep({ report, isComplete }: { report: any; isComplete: boolean }) {
    return (
        <div className="space-y-6 text-center">
            <div className="flex justify-center">
                {isComplete ? (
                    <div className="p-4 bg-green-100 rounded-full">
                        <CheckCircle className="w-12 h-12 text-green-600" />
                    </div>
                ) : (
                    <div className="p-4 bg-blue-100 rounded-full">
                        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
                    </div>
                )}
            </div>

            <div>
                <h3 className="text-xl font-semibold text-gray-900">
                    {isComplete ? 'Generation Complete!' : 'Generating SEO Pages...'}
                </h3>
                <p className="text-sm text-gray-600 mt-2">
                    {isComplete
                        ? 'Your SEO pages have been successfully generated and are now live.'
                        : 'Please wait while we create your SEO combinations. This may take a few minutes.'}
                </p>
            </div>

            {report && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-green-50 rounded-lg">
                        <div className="text-2xl font-bold text-green-600">
                            {report.combinationsGenerated}
                        </div>
                        <div className="text-sm text-green-800">Pages Generated</div>
                    </div>
                    {(report.combinationsAlreadyExisted ?? 0) > 0 ? (
                        <div className="p-4 bg-amber-50 rounded-lg">
                            <div className="text-2xl font-bold text-amber-700">
                                {report.combinationsAlreadyExisted}
                            </div>
                            <div className="text-sm text-amber-800">Already Existed</div>
                        </div>
                    ) : null}
                    <div className="p-4 bg-blue-50 rounded-lg">
                        <div className="text-2xl font-bold text-blue-600">
                            {Math.round(report.performance.durationMs / 1000)}s
                        </div>
                        <div className="text-sm text-blue-800">Duration</div>
                    </div>
                    <div className="p-4 bg-purple-50 rounded-lg">
                        <div className="text-2xl font-bold text-purple-600">
                            {report.performance.combinationsPerSecond}
                        </div>
                        <div className="text-sm text-purple-800">Pages/Second</div>
                    </div>
                </div>
            )}

            {report?.errors?.length > 0 && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-left">
                    <h4 className="font-medium text-red-800 mb-2">
                        Errors ({report.errors.length}):
                    </h4>
                    <div className="max-h-32 overflow-y-auto space-y-1">
                        {report.errors.slice(0, 5).map((error: any, index: number) => (
                            <div key={index} className="text-sm text-red-700">
                                • {error.combination}: {error.error}
                            </div>
                        ))}
                        {report.errors.length > 5 && (
                            <div className="text-sm text-red-600">
                                ... and {report.errors.length - 5} more
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default SeoCombinationWizard;
