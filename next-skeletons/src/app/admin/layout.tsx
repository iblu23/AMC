/**
 * NEXT.JS PREP: Admin Layout
 * Replaces: src/components/AdminLayout.tsx + ProtectedRoute.tsx
 * 
 * MIGRATION NOTES:
 * - 'use client' — needs auth check (JWT from cookie/localStorage)
 * - No LandingHeader, Footer, Partners — clean admin layout
 * - Sidebar navigation from AdminDashboard.tsx
 * - Auth redirect to /admin/login if not authenticated
 */

'use client';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // TODO: Port auth check from ProtectedRoute.tsx
  // const token = localStorage.getItem('admin_token');
  // if (!token) redirect('/admin/login');

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar from AdminDashboard.tsx */}
      <main>{children}</main>
    </div>
  );
}
