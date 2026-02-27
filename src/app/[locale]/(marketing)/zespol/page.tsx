/* eslint-disable react-refresh/only-export-components */
import type { Metadata } from 'next';
import { DOCTORS } from '@/lib/seoConfig';
import { buildPhysicianSchema, buildMedicalClinicSchema } from '@/lib/medicalSchema';
import { generatePageMetadata } from '@/lib/generatePageMetadata';
import StaffPageClient from './_client';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return generatePageMetadata({
        title: 'Our Medical Team – Board-Certified Specialists',
        description:
            'Meet the expert team at Art Medical Center AMC in Szczecin. Led by Dr. Artur Śliwiński, a board-certified plastic surgeon with 15+ years of experience.',
        canonical: '/zespol',
        keywords: [
            'plastic surgeon Szczecin',
            'Dr Artur Śliwiński',
            'medical team',
            'board-certified plastic surgeon',
            'zespół medyczny',
        ],
        medical: {
            contentType: 'MedicalTeamPage',
        },
        locale,
    });
}

const doctorSchemas = DOCTORS.filter((d) =>
    d.medicalSpecialty.some((s) =>
        [
            'Plastic Surgery',
            'Reconstructive Surgery',
            'Aesthetic Surgery',
            'General Surgery',
            'Oncological Surgery',
            'Orthopedics',
            'Traumatology',
            'Gynecology',
            'Obstetrics',
            'Anesthesiology',
        ].includes(s)
    )
).map((doctor) => buildPhysicianSchema(doctor));

const schemas = [buildMedicalClinicSchema(), ...doctorSchemas];

export default function StaffPage() {
    return (
        <>
            {schemas.map((schema, i) => (
                <script
                    key={i}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
                />
            ))}
            <StaffPageClient />
        </>
    );
}
