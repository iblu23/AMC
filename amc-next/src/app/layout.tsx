import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'Art Medical Center — Medycyna Estetyczna Szczecin',
    description:
        'Art Medical Center to miejsce, gdzie luksus spotyka się z nauką. Odkryj najwyższy standard opieki i nowoczesne zabiegi chirurgii plastycznej w Szczecinie.',
    icons: {
        icon: '/favicon.png',
    },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return children;
}
