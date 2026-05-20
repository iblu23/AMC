import type { ReactNode } from 'react';
import PageIntroBackground from '@/components/PageIntroBackground';

interface LocalSeoPageShellProps {
    children: ReactNode;
    className?: string;
}

/** Marketing-aligned page wrapper: transparent canvas + intro gradient (matches procedure hub). */
export function LocalSeoPageShell({ children, className = '' }: LocalSeoPageShellProps) {
    return (
        <div
            className={`pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden ${className}`}
        >
            <PageIntroBackground />
            <div className="relative z-10">{children}</div>
        </div>
    );
}
