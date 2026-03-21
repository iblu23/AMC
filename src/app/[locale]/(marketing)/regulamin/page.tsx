import type { Metadata } from 'next';
import { TermsOfUseContent } from '@/components/terms/TermsOfUseContent';

export const metadata: Metadata = {
    title: 'Regulamin | Warunki Korzystania',
    description:
        'Regulamin i warunki korzystania z platformy Art Medical Center — zgodne z RODO/GDPR, HIPAA i ISO 27001.',
};

export default function TermsOfUsePage() {
    return <TermsOfUseContent />;
}
