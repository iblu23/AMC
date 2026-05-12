// Client Components (hydration islands)
export { BookingCTA } from './BookingCTA.client';
export { BookingWidgetSkeleton } from './BookingWidgetSkeleton';
export { ConsultationShell } from './ConsultationShell.client';
export {
    DoctorSelector,
    SelectedDoctorPanel,
    requiresReceptionBooking,
    ARTUR_RECEPTION_MESSAGE,
    EXTERNAL_BOOKING_URL,
} from './DoctorSelector.client';

// Server Components
export { ConsultationPageServer } from './ConsultationPage.server';

// Types (shared, no server-only dependency)
export type { StaffMember } from '../_lib/types';

// Glassmorphism Utilities
export {
    glassPrimary,
    glassSecondary,
    glassSubtle,
    glassIcon,
    glassContainer,
    glassGPU,
    glassDisabled,
    glassFallback,
    GLASS_VARIANTS,
    glassStyles,
} from '../_lib/glassmorphism-optimized';
