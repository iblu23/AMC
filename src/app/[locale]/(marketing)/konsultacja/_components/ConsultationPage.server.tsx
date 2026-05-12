import 'server-only';

import { getTranslations } from 'next-intl/server';
import { ConsultationShell } from './ConsultationShell.client';
import {
    fetchAvailableDoctors,
    type StaffMember,
} from '../_lib/doctorAvailabilityCache';

interface ConsultationPageServerProps {
    locale: string;
}

export async function ConsultationPageServer({ locale }: ConsultationPageServerProps) {
    const t = await getTranslations({ locale, namespace: 'consultation' });
    const consultationTitle = t('title');
    
    // Fetch doctors server-side with Next.js cache tagging
    // - Cached at fetch level with 'available-doctors' tag
    // - Revalidated via revalidateTag() after admin updates
    // - Falls back gracefully on API errors
    const initialStaff = await fetchAvailableDoctors(locale);

    return (
        <ConsultationShell
            initialStaff={initialStaff}
            consultationTitle={consultationTitle}
        />
    );
}

export { fetchAvailableDoctors };
export type { StaffMember };
