import { db } from '@/db/drizzle';
import { adminWebauthnChallenges, adminWebauthnCredentials } from '@/db/schema';
import { and, asc, eq, isNull, lt, sql } from 'drizzle-orm';

export type AdminWebauthnCredentialRecord = {
    id: number;
    admin_user_id: number;
    credential_id: string;
    credential_public_key_encrypted: string;
    counter: number;
    transports: string | null;
    aaguid: string | null;
    attestation_format: string;
    device_type: string;
    backed_up: number;
    nickname: string | null;
    last_used_at: string | null;
    revoked_at: string | null;
    created_at: string;
};

export type AdminWebauthnChallengeRecord = {
    id: number;
    admin_user_id: number;
    challenge_type: string;
    operation: string | null;
    challenge: string;
    expires_at: string;
    consumed_at: string | null;
};

export async function createWebauthnChallenge(input: {
    adminUserId: number;
    challengeType: 'registration' | 'authentication';
    operation: string | null;
    challenge: string;
    expiresAt: Date;
}): Promise<number> {
    const rows = await db
        .insert(adminWebauthnChallenges)
        .values({
            adminUserId: input.adminUserId,
            challengeType: input.challengeType,
            operation: input.operation,
            challenge: input.challenge,
            expiresAt: input.expiresAt,
        })
        .returning({ id: adminWebauthnChallenges.id });

    return rows[0]?.id ?? 0;
}

export async function consumeWebauthnChallenge(input: {
    challengeId: number;
    adminUserId: number;
    challengeType: 'registration' | 'authentication';
}): Promise<AdminWebauthnChallengeRecord | null> {
    const rows = await db
        .update(adminWebauthnChallenges)
        .set({ consumedAt: sql`CURRENT_TIMESTAMP` })
        .where(
            and(
                eq(adminWebauthnChallenges.id, input.challengeId),
                eq(adminWebauthnChallenges.adminUserId, input.adminUserId),
                eq(adminWebauthnChallenges.challengeType, input.challengeType),
                isNull(adminWebauthnChallenges.consumedAt)
            )
        )
        .returning({
            id: adminWebauthnChallenges.id,
            admin_user_id: adminWebauthnChallenges.adminUserId,
            challenge_type: adminWebauthnChallenges.challengeType,
            operation: adminWebauthnChallenges.operation,
            challenge: adminWebauthnChallenges.challenge,
            expires_at: sql<string>`${adminWebauthnChallenges.expiresAt}::text`,
            consumed_at: sql<string | null>`${adminWebauthnChallenges.consumedAt}::text`,
        });

    return (rows[0] as AdminWebauthnChallengeRecord | undefined) ?? null;
}

export async function pruneExpiredWebauthnChallenges(): Promise<void> {
    await db
        .delete(adminWebauthnChallenges)
        .where(lt(adminWebauthnChallenges.expiresAt, sql`CURRENT_TIMESTAMP - INTERVAL '1 day'`));
}

export async function listActiveWebauthnCredentialsByUser(
    adminUserId: number
): Promise<AdminWebauthnCredentialRecord[]> {
    const rows = await db
        .select({
            id: adminWebauthnCredentials.id,
            admin_user_id: adminWebauthnCredentials.adminUserId,
            credential_id: adminWebauthnCredentials.credentialId,
            credential_public_key_encrypted: adminWebauthnCredentials.credentialPublicKeyEncrypted,
            counter: adminWebauthnCredentials.counter,
            transports: adminWebauthnCredentials.transports,
            aaguid: adminWebauthnCredentials.aaguid,
            attestation_format: adminWebauthnCredentials.attestationFormat,
            device_type: adminWebauthnCredentials.deviceType,
            backed_up: adminWebauthnCredentials.backedUp,
            nickname: adminWebauthnCredentials.nickname,
            last_used_at: sql<string | null>`${adminWebauthnCredentials.lastUsedAt}::text`,
            revoked_at: sql<string | null>`${adminWebauthnCredentials.revokedAt}::text`,
            created_at: sql<string>`${adminWebauthnCredentials.createdAt}::text`,
        })
        .from(adminWebauthnCredentials)
        .where(
            and(
                eq(adminWebauthnCredentials.adminUserId, adminUserId),
                isNull(adminWebauthnCredentials.revokedAt)
            )
        )
        .orderBy(asc(adminWebauthnCredentials.createdAt));

    return rows as AdminWebauthnCredentialRecord[];
}

export async function getActiveWebauthnCredentialByCredentialId(
    credentialId: string
): Promise<AdminWebauthnCredentialRecord | null> {
    const rows = await db
        .select({
            id: adminWebauthnCredentials.id,
            admin_user_id: adminWebauthnCredentials.adminUserId,
            credential_id: adminWebauthnCredentials.credentialId,
            credential_public_key_encrypted: adminWebauthnCredentials.credentialPublicKeyEncrypted,
            counter: adminWebauthnCredentials.counter,
            transports: adminWebauthnCredentials.transports,
            aaguid: adminWebauthnCredentials.aaguid,
            attestation_format: adminWebauthnCredentials.attestationFormat,
            device_type: adminWebauthnCredentials.deviceType,
            backed_up: adminWebauthnCredentials.backedUp,
            nickname: adminWebauthnCredentials.nickname,
            last_used_at: sql<string | null>`${adminWebauthnCredentials.lastUsedAt}::text`,
            revoked_at: sql<string | null>`${adminWebauthnCredentials.revokedAt}::text`,
            created_at: sql<string>`${adminWebauthnCredentials.createdAt}::text`,
        })
        .from(adminWebauthnCredentials)
        .where(
            and(
                eq(adminWebauthnCredentials.credentialId, credentialId),
                isNull(adminWebauthnCredentials.revokedAt)
            )
        )
        .limit(1);

    return (rows[0] as AdminWebauthnCredentialRecord | undefined) ?? null;
}

export async function insertWebauthnCredential(input: {
    adminUserId: number;
    credentialId: string;
    credentialPublicKeyEncrypted: string;
    counter: number;
    transports: string | null;
    aaguid: string | null;
    attestationFormat: string;
    deviceType: string;
    backedUp: boolean;
    nickname: string | null;
}): Promise<number> {
    const rows = await db
        .insert(adminWebauthnCredentials)
        .values({
            adminUserId: input.adminUserId,
            credentialId: input.credentialId,
            credentialPublicKeyEncrypted: input.credentialPublicKeyEncrypted,
            counter: input.counter,
            transports: input.transports,
            aaguid: input.aaguid,
            attestationFormat: input.attestationFormat,
            deviceType: input.deviceType,
            backedUp: input.backedUp ? 1 : 0,
            nickname: input.nickname,
        })
        .returning({ id: adminWebauthnCredentials.id });

    return rows[0]?.id ?? 0;
}

export async function updateWebauthnCredentialCounter(input: {
    credentialId: string;
    counter: number;
}): Promise<void> {
    await db
        .update(adminWebauthnCredentials)
        .set({
            counter: input.counter,
            lastUsedAt: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(
            and(
                eq(adminWebauthnCredentials.credentialId, input.credentialId),
                isNull(adminWebauthnCredentials.revokedAt)
            )
        );
}

export async function revokeWebauthnCredentialById(input: {
    credentialId: number;
    adminUserId: number;
}): Promise<boolean> {
    const rows = await db
        .update(adminWebauthnCredentials)
        .set({
            revokedAt: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(
            and(
                eq(adminWebauthnCredentials.id, input.credentialId),
                eq(adminWebauthnCredentials.adminUserId, input.adminUserId),
                isNull(adminWebauthnCredentials.revokedAt)
            )
        )
        .returning({ id: adminWebauthnCredentials.id });

    return rows.length > 0;
}
