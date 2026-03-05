import type { Metadata } from 'next';
import { PrivacyPolicyContent } from '@/components/privacy/PrivacyPolicyContent';

export const metadata: Metadata = {
    title: 'Polityka Prywatności',
    description: 'Informacje o przetwarzaniu danych osobowych zgodnie z RODO/GDPR',
};

export default function PrivacyPolicyPage() {
    return <PrivacyPolicyContent />;
}
