import { AdminProviders } from '../adminProviders';

/**
 * Locales `/[locale]/admin/*` (outside the `(admin)` route group) still need the
 * same client data boundary as the workspace. Keeps TanStack Query + post-FCP
 * contexts off marketing routes.
 */
export default function LocaleAdminSubtreeLayout({ children }: { children: React.ReactNode }) {
    return <AdminProviders>{children}</AdminProviders>;
}
