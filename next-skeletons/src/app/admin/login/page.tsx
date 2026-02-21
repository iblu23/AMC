/**
 * NEXT.JS PREP: Admin Login Page
 * Replaces: src/pages/admin/AdminLogin.tsx (8K lines)
 * 
 * MIGRATION NOTES:
 * - 'use client' — form state, fetch to /api/auth/login
 * - JWT stored in httpOnly cookie (more secure than localStorage)
 * - Redirect to /admin on success
 * - hCaptcha integration
 */

'use client';

export default function AdminLoginPage() {
  return <div><h1>Admin Login — Skeleton</h1></div>;
}
