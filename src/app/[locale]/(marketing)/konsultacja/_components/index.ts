// Client Components (hydration islands)
export { BookingCTA } from './BookingCTA.client';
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

// Cache Utilities
export {
    fetchAvailableDoctors,
    DOCTOR_CACHE_TAGS,
    DOCTOR_CACHE_TTL,
    revalidateDoctorAvailability,
    revalidateDoctorsAction,
} from '../_lib/doctorAvailabilityCache';

// Types
export type { StaffMember } from '../_lib/doctorAvailabilityCache';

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
