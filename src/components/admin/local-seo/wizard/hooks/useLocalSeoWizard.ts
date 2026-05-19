'use client';

import { useState, useCallback, useMemo } from 'react';
import type { InferSelectModel } from 'drizzle-orm';
import type { locations } from '@/db/schema';
import type { 
    WizardStep, 
    WizardState, 
    WizardDoctor, 
    WizardProcedure,
    SchemaMarkupConfig,
    UrlConfig,
    CreateLandingPageResult 
} from '../types';
import { DEFAULT_SCHEMA_CONFIG } from '../types';
import { generateLandingPageSlug } from '../utils/slugGenerator';

type Location = InferSelectModel<typeof locations>;

export function useLocalSeoWizard() {
    const [state, setState] = useState<WizardState>({
        step: 'location',
        location: null,
        doctor: null,
        procedure: null,
        schemaConfig: DEFAULT_SCHEMA_CONFIG as SchemaMarkupConfig,
        urlConfig: {
            locationSlug: '',
            doctorSlug: '',
            procedureSlug: '',
            autoGenerate: true,
        },
        generatedSlug: '',
        finalUrl: '',
    });

    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const setLocation = useCallback((location: Location | null) => {
        setState((prev) => ({
            ...prev,
            location,
            // Reset downstream selections when location changes
            doctor: null,
            procedure: null,
            urlConfig: {
                ...prev.urlConfig,
                locationSlug: location?.slug || '',
            },
        }));
    }, []);

    const setDoctor = useCallback((doctor: WizardDoctor | null) => {
        setState((prev) => ({
            ...prev,
            doctor,
            // Reset procedure when doctor changes
            procedure: null,
            urlConfig: {
                ...prev.urlConfig,
                doctorSlug: doctor?.slug || '',
            },
        }));
    }, []);

    const setProcedure = useCallback((procedure: WizardProcedure | null) => {
        setState((prev) => ({
            ...prev,
            procedure,
            urlConfig: {
                ...prev.urlConfig,
                procedureSlug: procedure?.slug || '',
            },
        }));
    }, []);

    const setSchemaConfig = useCallback((config: Partial<SchemaMarkupConfig>) => {
        setState((prev) => ({
            ...prev,
            schemaConfig: {
                ...prev.schemaConfig,
                ...config,
            },
        }));
    }, []);

    const setUrlConfig = useCallback((config: Partial<UrlConfig>) => {
        setState((prev) => ({
            ...prev,
            urlConfig: {
                ...prev.urlConfig,
                ...config,
            },
        }));
    }, []);

    const generateSlug = useCallback(() => {
        if (!state.doctor || !state.procedure) return;
        
        const slug = generateLandingPageSlug({
            doctorSlug: state.doctor.slug,
            procedureSlug: state.procedure.slug,
        });
        
        setState((prev) => ({
            ...prev,
            generatedSlug: slug,
            finalUrl: `/locations/${prev.urlConfig.locationSlug}/${slug}`,
        }));
    }, [state.doctor, state.procedure, state.urlConfig.locationSlug]);

    const validateStep = useCallback((step: WizardStep): boolean => {
        switch (step) {
            case 'location':
                return !!state.location;
            case 'doctor':
                return !!state.doctor;
            case 'procedure':
                return !!state.procedure;
            case 'schema':
                return !!state.schemaConfig.localBusiness && !!state.generatedSlug;
            default:
                return false;
        }
    }, [state]);

    const createLandingPage = useCallback(async (): Promise<CreateLandingPageResult> => {
        setIsCreating(true);
        setError(null);

        try {
            // Generate slug if not already done
            const slug = state.generatedSlug || generateLandingPageSlug({
                doctorSlug: state.doctor!.slug,
                procedureSlug: state.procedure!.slug,
            });

            const response = await fetch('/api/local-seo/wizard/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    locationId: state.location!.id,
                    staffId: state.doctor!.id,
                    procedureId: state.procedure!.id,
                    pageSlug: slug,
                    schemaConfig: state.schemaConfig,
                    urlConfig: state.urlConfig,
                    titleVariant: `${state.doctor!.name} — ${state.procedure!.name} — ${state.location!.name}`,
                    descriptionVariant: state.procedure?.description,
                    h1Override: `${state.doctor!.name} — ${state.procedure!.name}`,
                    focusKeywords: [
                        state.doctor!.name,
                        state.procedure!.name,
                        state.location!.name,
                        state.location!.country,
                    ].filter(Boolean).join(', '),
                }),
            });

            const data = await response.json();

            if (!data.success) {
                throw new Error(data.error || 'Failed to create landing page');
            }

            return {
                success: true,
                landingPageId: data.data.id,
                url: data.data.url,
            };
        } catch (err) {
            const message = err instanceof Error ? err.message : 'Unknown error';
            setError(message);
            return {
                success: false,
                error: message,
            };
        } finally {
            setIsCreating(false);
        }
    }, [state]);

    const reset = useCallback(() => {
        setState({
            step: 'location',
            location: null,
            doctor: null,
            procedure: null,
            schemaConfig: DEFAULT_SCHEMA_CONFIG as SchemaMarkupConfig,
            urlConfig: {
                locationSlug: '',
                doctorSlug: '',
                procedureSlug: '',
                autoGenerate: true,
            },
            generatedSlug: '',
            finalUrl: '',
        });
        setError(null);
        setIsCreating(false);
    }, []);

    // Auto-generate slug when doctor and procedure are selected
    useMemo(() => {
        if (state.doctor && state.procedure && !state.generatedSlug) {
            generateSlug();
        }
    }, [state.doctor, state.procedure, state.generatedSlug, generateSlug]);

    return {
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
    };
}
