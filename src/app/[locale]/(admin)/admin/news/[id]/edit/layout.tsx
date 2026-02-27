import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Edit Article — Admin',
    robots: { index: false, follow: false },
};

export default function NewsArticleEditLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
