'use client';

import { useState, useCallback } from 'react';
import { ArrowRight, ArrowLeft, CheckCircle, MapPin, User, Stethoscope, Link2, Sparkles } from 'lucide-react';
import { useLocalSeoWizard } from './hooks/useLocalSeoWizard';
import { LocationStep } from './steps/LocationStep';
import { DoctorStep } from './steps/DoctorStep';
import { ProcedureStep } from './steps/ProcedureStep';
import { SchemaMarkupStep } from './steps/SchemaMarkupStep';
import { WizardProgress } from './components/WizardProgress';
import { WizardSummary } from './components/WizardSummary';
import type { WizardStep } from './types';

interface LocalSeoWizardContainerProps {
    onComplete?: () => void;
    onCancel?: () => void;
}

export function LocalSeoWizardContainer({ onComplete, onCancel }: LocalSeoWizardContainerProps) {
    const [currentStep, setCurrentStep] = useState<WizardStep>('location');
    const [showSummary, setShowSummary] = useState(false);
    
    const {
        state,
        setLocation,
        setDoctor,
        setProcedure,
        setSchemaConfig,
        setUrlConfig,
        generateSlug,
        validateStep,
        createLandingPage,
        isCreating,
        error,
        reset,
    } = useLocalSeoWizard();

    const steps: { id: WizardStep; label: string; icon: typeof MapPin }[] = [
        { id: 'location', label: 'Location', icon: MapPin },
        { id: 'doctor', label: 'Doctor', icon: User },
        { id: 'procedure', label: 'Procedure', icon: Stethoscope },
        { id: 'schema', label: 'Schema & URL', icon: Link2 },
    ];

    const currentStepIndex = steps.findIndex((s) => s.id === currentStep);

    const handleNext = useCallback(() => {
        if (!validateStep(currentStep)) return;
        
        if (currentStep === 'schema') {
            setShowSummary(true);
        } else {
            const nextIndex = currentStepIndex + 1;
            if (nextIndex < steps.length) {
                setCurrentStep(steps[nextIndex].id as WizardStep);
            }
        }
    }, [currentStep, currentStepIndex, steps, validateStep]);

    const handleBack = useCallback(() => {
        if (showSummary) {
            setShowSummary(false);
            return;
        }
        const prevIndex = currentStepIndex - 1;
        if (prevIndex >= 0) {
            setCurrentStep(steps[prevIndex].id as WizardStep);
        }
    }, [currentStepIndex, steps, showSummary]);

    const handleCreate = useCallback(async () => {
        const result = await createLandingPage();
        if (result.success) {
            onComplete?.();
        }
    }, [createLandingPage, onComplete]);

    const handleCancel = useCallback(() => {
        reset();
        onCancel?.();
    }, [reset, onCancel]);

    const canProceed = validateStep(currentStep);

    return (
        <div className="w-full max-w-6xl mx-auto">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#775262] to-[#5B3B4A] flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold text-[#2D202C]">
                            Local SEO Landing Page Wizard
                        </h2>
                        <p className="text-sm text-[#8FA0B4]">
                            Create optimized location-specific landing pages with structured data
                        </p>
                    </div>
                </div>
            </div>

            {/* Progress Bar */}
            <WizardProgress steps={steps} currentStep={currentStep} />

            {/* Main Content */}
            <div className="mt-8 bg-white rounded-2xl border border-[#E8E3E1]/60 shadow-[0_2px_12px_rgba(45,32,44,0.06)] overflow-hidden">
                {showSummary ? (
                    <WizardSummary
                        state={state}
                        onEdit={(step) => {
                            setShowSummary(false);
                            setCurrentStep(step);
                        }}
                        onCreate={handleCreate}
                        isCreating={isCreating}
                        error={error}
                    />
                ) : (
                    <div className="p-6 lg:p-8">
                        {/* Step Content */}
                        <div className="min-h-[400px]">
                            {currentStep === 'location' && (
                                <LocationStep
                                    selectedLocation={state.location}
                                    onSelect={setLocation}
                                />
                            )}
                            {currentStep === 'doctor' && (
                                <DoctorStep
                                    selectedDoctor={state.doctor}
                                    onSelect={setDoctor}
                                    locationId={state.location?.id}
                                />
                            )}
                            {currentStep === 'procedure' && (
                                <ProcedureStep
                                    selectedProcedure={state.procedure}
                                    onSelect={setProcedure}
                                    doctorId={state.doctor?.id}
                                />
                            )}
                            {currentStep === 'schema' && (
                                <SchemaMarkupStep
                                    config={state.schemaConfig}
                                    urlConfig={state.urlConfig}
                                    onConfigChange={setSchemaConfig}
                                    onUrlConfigChange={setUrlConfig}
                                    generatedSlug={state.generatedSlug}
                                    onRegenerateSlug={() => generateSlug()}
                                    location={state.location}
                                    doctor={state.doctor}
                                    procedure={state.procedure}
                                />
                            )}
                        </div>

                        {/* Error Display */}
                        {error && (
                            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4">
                                <p className="text-sm text-red-700">{error}</p>
                            </div>
                        )}

                        {/* Navigation */}
                        <div className="mt-8 flex items-center justify-between pt-6 border-t border-[#E8E3E1]">
                            <button
                                onClick={handleCancel}
                                className="px-4 py-2 text-sm text-[#5A6A7E] hover:text-[#2D202C] transition-colors"
                            >
                                Cancel
                            </button>
                            
                            <div className="flex items-center gap-3">
                                {currentStepIndex > 0 && (
                                    <button
                                        onClick={handleBack}
                                        className="px-5 py-2.5 rounded-full border border-[#E8E3E1] text-sm font-medium text-[#5A6A7E] hover:bg-[#F0E8EF]/40 transition-colors inline-flex items-center gap-2"
                                    >
                                        <ArrowLeft className="w-4 h-4" />
                                        Back
                                    </button>
                                )}
                                
                                <button
                                    onClick={handleNext}
                                    disabled={!canProceed}
                                    className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#775262] to-[#5B3B4A] text-white text-sm font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all inline-flex items-center gap-2"
                                >
                                    {currentStep === 'schema' ? (
                                        <>
                                            <CheckCircle className="w-4 h-4" />
                                            Review & Create
                                        </>
                                    ) : (
                                        <>
                                            Next
                                            <ArrowRight className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default LocalSeoWizardContainer;
