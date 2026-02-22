import { query } from '@/server/db/query';

export type AdminUserWithPassword = {
    id: number;
    email: string;
    password_hash: string;
    name: string;
    role: string;
};

export type AdminUser = {
    id: number;
    email: string;
    name: string;
    role: string;
};

export type AdminUserMe = {
    id: number;
    email: string;
    name: string;
    role: string;
    last_login: string | null;
};

export type AdminUserPassword = {
    id: number;
    password_hash: string;
};

export async function findActiveAdminUserByEmailWithPassword(
    email: string
): Promise<AdminUserWithPassword | null> {
    const { rows } = await query<AdminUserWithPassword>(
        'SELECT id, email, password_hash, name, role FROM admin_users WHERE email = $1 AND is_active = 1',
        [email]
    );

    return rows[0] ?? null;
}

export async function updateAdminLastLogin(userId: number): Promise<void> {
    await query('UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = $1', [userId]);
}

export async function findAdminUserById(userId: number): Promise<AdminUserMe | null> {
    const { rows } = await query<AdminUserMe>(
        'SELECT id, email, name, role, last_login FROM admin_users WHERE id = $1',
        [userId]
    );

    return rows[0] ?? null;
}

export async function findAdminUserPasswordById(userId: number): Promise<AdminUserPassword | null> {
    const { rows } = await query<AdminUserPassword>(
        'SELECT id, password_hash FROM admin_users WHERE id = $1',
        [userId]
    );

    return rows[0] ?? null;
}

export async function countAdminUsers(): Promise<number> {
    const { rows } = await query<{ count: string }>('SELECT COUNT(*) as count FROM admin_users');
    return Number.parseInt(rows[0]?.count ?? '0', 10);
}

export async function findAdminUserByEmail(email: string): Promise<AdminUser | null> {
    const { rows } = await query<AdminUser>(
        'SELECT id, email, name, role FROM admin_users WHERE email = $1',
        [email]
    );

    return rows[0] ?? null;
}

export async function insertAdminUser(input: {
    email: string;
    passwordHash: string;
    name: string;
    role: string;
}): Promise<AdminUser> {
    const { rows } = await query<AdminUser>(
        'INSERT INTO admin_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
        [input.email, input.passwordHash, input.name, input.role]
    );

    return rows[0];
}

export async function updateAdminUserPassword(userId: number, passwordHash: string): Promise<void> {
    await query('UPDATE admin_users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
}
