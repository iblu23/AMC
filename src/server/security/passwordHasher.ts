import bcrypt from 'bcryptjs';
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';

function getArgon2MemoryCost(): number {
    const parsed = Number.parseInt(process.env.AUTH_ARGON2_MEMORY_KIB ?? '65536', 10);
    if (Number.isNaN(parsed)) {
        return 65536;
    }
    return Math.max(19456, parsed);
}

function getArgon2TimeCost(): number {
    const parsed = Number.parseInt(process.env.AUTH_ARGON2_ITERATIONS ?? '3', 10);
    if (Number.isNaN(parsed)) {
        return 3;
    }
    return Math.max(2, parsed);
}

function getArgon2Parallelism(): number {
    const parsed = Number.parseInt(process.env.AUTH_ARGON2_PARALLELISM ?? '1', 10);
    if (Number.isNaN(parsed)) {
        return 1;
    }
    return Math.max(1, parsed);
}

export function isArgon2Hash(hash: string): boolean {
    return hash.startsWith('$argon2id$');
}

export async function hashAdminPassword(plainTextPassword: string): Promise<string> {
    return argon2Hash(plainTextPassword, {
        algorithm: 2,
        memoryCost: getArgon2MemoryCost(),
        timeCost: getArgon2TimeCost(),
        parallelism: getArgon2Parallelism(),
    });
}

export async function verifyAdminPassword(
    plainTextPassword: string,
    storedHash: string
): Promise<{ valid: boolean; requiresRehash: boolean }> {
    try {
        if (isArgon2Hash(storedHash)) {
            const valid = await argon2Verify(storedHash, plainTextPassword);
            return {
                valid,
                requiresRehash: false,
            };
        }

        const valid = await bcrypt.compare(plainTextPassword, storedHash);

        return {
            valid,
            requiresRehash: valid,
        };
    } catch {
        return {
            valid: false,
            requiresRehash: false,
        };
    }
}
