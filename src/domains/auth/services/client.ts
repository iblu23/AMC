import { adminApi } from '@/services/adminApi';

export async function getCurrentUser() {
    return adminApi.getCurrentUser();
}

export async function login(email: string, password: string) {
    return adminApi.login(email, password);
}

export function clearAuthToken() {
    adminApi.clearToken();
}
