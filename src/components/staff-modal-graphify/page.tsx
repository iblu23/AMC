import { notFound } from 'next/navigation';
import type { StaffMember } from '@/components/StaffModal';
import { getActiveStaffBySlug } from '@/server/services/staffPublicService';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import StaffSlugModal from '../../StaffSlugModal';

function parseList(value?: string | null): string[] {
    return (value ?? '')
        .split(/[,\n]/)
        .map((item) => item.trim())
        .filter(Boolean);
}

export default async function StaffModalInterceptPage({
    params,
}: {
    params: Promise<{ locale: string; slug: string }>;
}) {
    const { locale, slug } = await params;
    const staff = await getActiveStaffBySlug(slug, locale);

    if (!staff) {
        notFound();
    }

    const modalStaff: StaffMember = {
        id: staff.id,
        name: staff.name,
        role: staff.title + (staff.specialization ? ` - ${staff.specialization}` : ''),
        image: resolveMediaUrl(staff.image_url || '') || '/images/logo/logo.webp',
        bio: staff.bio || undefined,
        isArturSliwinski: staff.name.toLowerCase().includes('artur'),
        specializations: parseList(staff.specialties || staff.specialization),
        topSkills: staff.top_skills || undefined,
        patientStyle: staff.patient_style || undefined,
        groupsClubs: parseList(staff.groups_clubs),
        bestProcedures: parseList(staff.best_procedures),
        notableAchievements: parseList(staff.achievements),
        stats: {
            totalSurgeries: staff.total_surgeries || undefined,
            happyPatientsPercent: staff.happy_patients_percent || undefined,
        },
    };

    return <StaffSlugModal staff={modalStaff} />;
}
