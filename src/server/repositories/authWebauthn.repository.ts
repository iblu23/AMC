import { query } from '@/db/drizzle';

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
    const { rows } = await query<{ id: number }>(
        `INSERT INTO admin_webauthn_challenges
            (admin_user_id, challenge_type, operation, challenge, expires_at)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id`,
        [input.adminUserId, input.challengeType, input.operation, input.challenge, input.expiresAt]
    );

    return rows[0]?.id ?? 0;
}

export async function consumeWebauthnChallenge(input: {
    challengeId: number;
    adminUserId: number;
    challengeType: 'registration' | 'authentication';
}): Promise<AdminWebauthnChallengeRecord | null> {
    const { rows } = await query<AdminWebauthnChallengeRecord>(
        `UPDATE admin_webauthn_challenges
         SET consumed_at = CURRENT_TIMESTAMP
         WHERE id = $1
           AND admin_user_id = $2
           AND challenge_type = $3
           AND consumed_at IS NULL
         RETURNING id, admin_user_id, challenge_type, operation, challenge, expires_at, consumed_at`,
        [input.challengeId, input.adminUserId, input.challengeType]
    );

    return rows[0] ?? null;
}

export async function pruneExpiredWebauthnChallenges(): Promise<void> {
    await query(
        `DELETE FROM admin_webauthn_challenges
         WHERE expires_at < CURRENT_TIMESTAMP - INTERVAL '1 day'`
    );
}

export async function listActiveWebauthnCredentialsByUser(
    adminUserId: number
): Promise<AdminWebauthnCredentialRecord[]> {
    const { rows } = await query<AdminWebauthnCredentialRecord>(
        `SELECT id,
                admin_user_id,
                credential_id,
                credential_public_key_encrypted,
                counter,
                transports,
                aaguid,
                attestation_format,
                device_type,
                backed_up,
                nickname,
                last_used_at,
                revoked_at,
                created_at
         FROM admin_webauthn_credentials
         WHERE admin_user_id = $1
           AND revoked_at IS NULL
         ORDER BY created_at ASC`,
        [adminUserId]
    );

    return rows;
}

export async function getActiveWebauthnCredentialByCredentialId(
    credentialId: string
): Promise<AdminWebauthnCredentialRecord | null> {
    const { rows } = await query<AdminWebauthnCredentialRecord>(
        `SELECT id,
                admin_user_id,
                credential_id,
                credential_public_key_encrypted,
                counter,
                transports,
                aaguid,
                attestation_format,
                device_type,
                backed_up,
                nickname,
                last_used_at,
                revoked_at,
                created_at
         FROM admin_webauthn_credentials
         WHERE credential_id = $1
           AND revoked_at IS NULL
         LIMIT 1`,
        [credentialId]
    );

    return rows[0] ?? null;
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
    const { rows } = await query<{ id: number }>(
        `INSERT INTO admin_webauthn_credentials
            (admin_user_id, credential_id, credential_public_key_encrypted, counter, transports, aaguid, attestation_format, device_type, backed_up, nickname)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING id`,
        [
            input.adminUserId,
            input.credentialId,
            input.credentialPublicKeyEncrypted,
            input.counter,
            input.transports,
            input.aaguid,
            input.attestationFormat,
            input.deviceType,
            input.backedUp ? 1 : 0,
            input.nickname,
        ]
    );

    return rows[0]?.id ?? 0;
}

export async function updateWebauthnCredentialCounter(input: {
    credentialId: string;
    counter: number;
}): Promise<void> {
    await query(
        `UPDATE admin_webauthn_credentials
         SET counter = $2,
             last_used_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE credential_id = $1
           AND revoked_at IS NULL`,
        [input.credentialId, input.counter]
    );
}

export async function revokeWebauthnCredentialById(input: {
    credentialId: number;
    adminUserId: number;
}): Promise<boolean> {
    const { rows } = await query<{ id: number }>(
        `UPDATE admin_webauthn_credentials
         SET revoked_at = CURRENT_TIMESTAMP,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
           AND admin_user_id = $2
           AND revoked_at IS NULL
         RETURNING id`,
        [input.credentialId, input.adminUserId]
    );

    return rows.length > 0;
}
