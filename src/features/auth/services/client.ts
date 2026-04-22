import { adminApi } from '@/services/adminApi';

export async function getCurrentUser(options?: { bypassCache?: boolean }) {
    return adminApi.getCurrentUser(options);
}

export async function login(email: string, password: string) {
    return adminApi.login(email, password);
}

export async function extendSession() {
    return adminApi.extendSession();
}

export function clearAuthToken() {
    adminApi.clearToken();
}
