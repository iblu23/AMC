import { redirect } from 'next/navigation';

export default function AdminLoginRootRedirect() {
    redirect('/pl/admin/login');
}
