export interface LoginInput {
    email: string;
    password: string;
}

export interface AuthUser {
    id: number;
    email: string;
    name: string;
    role: string;
    permissions: string[];
    lastLogin?: string | null;
    isEmailVerified?: boolean;
    emailVerifiedAt?: string | null;
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';
