// Local SEO Wizard - Main exports

export { LocalSeoWizardContainer } from './LocalSeoWizardContainer';
export { default as LocalSeoWizardContainerDefault } from './LocalSeoWizardContainer';

// Steps
export { LocationStep } from './steps/LocationStep';
export { DoctorStep } from './steps/DoctorStep';
export { ProcedureStep } from './steps/ProcedureStep';
export { SchemaMarkupStep } from './steps/SchemaMarkupStep';

// Components
export { WizardProgress } from './components/WizardProgress';
export { WizardSummary } from './components/WizardSummary';

// Hooks
export { useLocalSeoWizard } from './hooks/useLocalSeoWizard';

// Utils
export {
    generateLandingPageSlug,
    generateLandingPageUrl,
    validateSlug,
    sanitizeSlugPart,
} from './utils/slugGenerator';

// Types
export type {
    WizardStep,
    WizardDoctor,
    WizardProcedure,
    SchemaMarkupConfig,
    UrlConfig,
    WizardState,
    CreateLandingPageResult,
} from './types';

export { DEFAULT_SCHEMA_CONFIG } from './types';
