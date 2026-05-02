'use client';

import {
    createContext,
    useContext,
    useState,
    useCallback,
    type ReactNode,
} from 'react';

export interface ProcedureFormData {
    name: string;
    description: string;
    category: string;
    h1: string;
    slug: string;
    seoData?: {
        seo_title?: string;
        seo_description?: string;
        seo_keywords?: string;
        og_title?: string;
        og_description?: string;
        canonical_url?: string;
        schema_markup?: string;
    };
    [key: string]: unknown;
}

interface ProcedureContextValue {
    formData: ProcedureFormData;
    setFormData: (data: Partial<ProcedureFormData>) => void;
    resetFormData: () => void;
    isDirty: boolean;
    setIsDirty: (dirty: boolean) => void;
    seoData: ProcedureFormData['seoData'];
    setSeoData: (data: ProcedureFormData['seoData']) => void;
    triggerAutoSave: () => void;
    setTriggerAutoSave: (fn: (() => void) | null) => void;
}

const defaultFormData: ProcedureFormData = {
    name: '',
    description: '',
    category: '',
    h1: '',
    slug: '',
    seoData: {},
};

const ProcedureContext = createContext<ProcedureContextValue | null>(null);

export function ProcedureProvider({ children }: { children: ReactNode }) {
    const [formData, setFormDataState] = useState<ProcedureFormData>(defaultFormData);
    const [isDirty, setIsDirty] = useState(false);
    const [seoData, setSeoDataState] = useState<ProcedureFormData['seoData']>({});
    const [autoSaveTrigger, setAutoSaveTrigger] = useState<(() => void) | null>(null);

    const setFormData = useCallback((data: Partial<ProcedureFormData>) => {
        setFormDataState((prev) => ({ ...prev, ...data }));
        setIsDirty(true);
    }, []);

    const setSeoData = useCallback((data: ProcedureFormData['seoData']) => {
        setSeoDataState(data);
        setIsDirty(true);
    }, []);

    const resetFormData = useCallback(() => {
        setFormDataState(defaultFormData);
        setSeoDataState({});
        setIsDirty(false);
    }, []);

    const triggerAutoSave = useCallback(() => {
        if (autoSaveTrigger) {
            autoSaveTrigger();
        }
    }, [autoSaveTrigger]);

    const setTriggerAutoSave = useCallback((fn: (() => void) | null) => {
        setAutoSaveTrigger(fn);
    }, []);

    return (
        <ProcedureContext.Provider
            value={{
                formData,
                setFormData,
                resetFormData,
                isDirty,
                setIsDirty,
                seoData,
                setSeoData,
                triggerAutoSave,
                setTriggerAutoSave,
            }}
        >
            {children}
        </ProcedureContext.Provider>
    );
}

export function useProcedureContext() {
    const context = useContext(ProcedureContext);
    if (!context) {
        throw new Error('useProcedureContext must be used within ProcedureProvider');
    }
    return context;
}

export function useProcedureForm() {
    const { formData, setFormData, resetFormData, isDirty, setIsDirty } = useProcedureContext();

    const updateField = useCallback(
        (field: keyof ProcedureFormData, value: unknown) => {
            setFormData({ [field]: value });
        },
        [setFormData]
    );

    return {
        formData,
        updateField,
        resetFormData,
        isDirty,
        setIsDirty,
    };
}

export function useProcedureSeo() {
    const { seoData, setSeoData, setFormData: _setFormData } = useProcedureContext();

    const updateSeoField = useCallback(
        (field: string, value: string) => {
            setSeoData({ ...seoData, [field]: value });
        },
        [seoData, setSeoData]
    );

    const autoGenerateSeo = useCallback(
        (generated: Record<string, string>) => {
            setSeoData({
                seo_title: generated.seoTitle,
                seo_description: generated.seoDescription,
                seo_keywords: generated.seoKeywords,
                og_title: generated.ogTitle,
                og_description: generated.ogDescription,
                canonical_url: generated.canonicalUrl,
            });
        },
        [setSeoData]
    );

    return {
        seoData,
        updateSeoField,
        autoGenerateSeo,
        setSeoData,
    };
}