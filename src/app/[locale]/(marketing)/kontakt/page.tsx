'use client';

import dynamic from 'next/dynamic';
import { SEO } from '@/components/SEO';
import { buildMedicalClinicSchema, buildLocalBusinessSchema } from '@/lib/medicalSchema';

const PageIntroBackground = dynamic(() => import('@/components/PageIntroBackground'));
const ContactComponent = dynamic(() => import('@/components/Contact'));

export default function ContactPage() {
    return (
        <div className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden">
            <SEO
                title="Contact Art Medical Center – Book Your Consultation"
                description="Get in touch with Art Medical Center AMC in Szczecin, Poland. Book a consultation for plastic surgery or aesthetic medicine. Phone: +48 797 702 401."
                canonical="/kontakt"
                keywords={[
                    'contact plastic surgeon',
                    'book consultation',
                    'Art Medical Center contact',
                    'konsultacja chirurgia plastyczna Szczecin',
                ]}
                structuredData={[buildMedicalClinicSchema(), buildLocalBusinessSchema()]}
            />
            <PageIntroBackground />
            <ContactComponent />
        </div>
    );
}
