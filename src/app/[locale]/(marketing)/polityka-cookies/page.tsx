import type { Metadata } from 'next';
import { CookiePolicyContent } from '@/components/cookies/CookiePolicyContent';

export const metadata: Metadata = {
    title: 'Polityka Cookies',
    description: 'Polityka dotycząca plików cookies w Art Medical Center',
};

export default function CookiePolicyPage() {
    return <CookiePolicyContent />;
}
