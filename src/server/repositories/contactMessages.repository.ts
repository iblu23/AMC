import { query } from '@/db/drizzle';
import type { ContactMessageStatus } from '@/server/validators/contactMessages';

export interface ContactMessageRow {
    id: number;
    name: string;
    email: string;
    subject: string;
    message: string;
    status: ContactMessageStatus;
    submission_hash: string;
    ip_address: string | null;
    user_agent: string | null;
    read_at: Date | null;
    archived_at: Date | null;
    created_at: Date;
    updated_at: Date;
}

interface ContactMessageWhereInput {
    search?: string;
    status?: ContactMessageStatus;
    from?: string;
    toExclusive?: string;
}

function buildWhereClause(input: ContactMessageWhereInput) {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (input.status) {
        params.push(input.status);
        clauses.push(`status = $${params.length}::contact_message_status`);
    }

    if (input.search) {
        params.push(`%${input.search}%`);
        clauses.push(
            `(name ILIKE $${params.length} OR email ILIKE $${params.length} OR subject ILIKE $${params.length} OR message ILIKE $${params.length})`
        );
    }

    if (input.from) {
        params.push(input.from);
        clauses.push(`created_at >= $${params.length}::timestamp`);
    }

    if (input.toExclusive) {
        params.push(input.toExclusive);
        clauses.push(`created_at < $${params.length}::timestamp`);
    }

    return {
        whereClause: clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '',
        params,
    };
}

export async function findDuplicateContactMessage(submissionHash: string, createdAfterIso: string) {
    const { rows } = await query<{ id: number }>(
        `SELECT id
         FROM contact_messages
         WHERE submission_hash = $1 AND created_at >= $2::timestamp
         ORDER BY created_at DESC
         LIMIT 1`,
        [submissionHash, createdAfterIso]
    );

    return rows[0] ?? null;
}

export async function insertContactMessage(input: {
    name: string;
    email: string;
    subject: string;
    message: string;
    submissionHash: string;
    ipAddress: string | null;
    userAgent: string | null;
}) {
    const { rows } = await query<ContactMessageRow>(
        `INSERT INTO contact_messages (
            name,
            email,
            subject,
            message,
            status,
            submission_hash,
            ip_address,
            user_agent,
            created_at,
            updated_at
        ) VALUES ($1, $2, $3, $4, 'new', $5, $6, $7, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        RETURNING *`,
        [
            input.name,
            input.email,
            input.subject,
            input.message,
            input.submissionHash,
            input.ipAddress,
            input.userAgent,
        ]
    );

    return rows[0] ?? null;
}

export async function listContactMessages(input: {
    search?: string;
    status?: ContactMessageStatus;
    from?: string;
    toExclusive?: string;
    sortColumn: 'created_at' | 'name' | 'email' | 'subject' | 'status';
    sortOrder: 'asc' | 'desc';
    limit: number;
    offset: number;
}) {
    const { whereClause, params } = buildWhereClause(input);
    const limitIndex = params.length + 1;
    const offsetIndex = params.length + 2;

    const { rows } = await query<ContactMessageRow>(
        `SELECT *
         FROM contact_messages
         ${whereClause}
         ORDER BY ${input.sortColumn} ${input.sortOrder}, id ${input.sortOrder}
         LIMIT $${limitIndex} OFFSET $${offsetIndex}`,
        [...params, input.limit, input.offset]
    );

    return rows;
}

export async function countContactMessages(input: ContactMessageWhereInput) {
    const { whereClause, params } = buildWhereClause(input);
    const { rows } = await query<{ total: string }>(
        `SELECT COUNT(*) AS total FROM contact_messages ${whereClause}`,
        params
    );

    return Number.parseInt(rows[0]?.total ?? '0', 10);
}

export async function countUnreadContactMessages() {
    const { rows } = await query<{ total: string }>(
        "SELECT COUNT(*) AS total FROM contact_messages WHERE status = 'new'"
    );

    return Number.parseInt(rows[0]?.total ?? '0', 10);
}

export async function updateContactMessageStatus(messageId: number, status: ContactMessageStatus) {
    const { rows } = await query<ContactMessageRow>(
        `UPDATE contact_messages
         SET status = $1::contact_message_status,
             read_at = CASE
                 WHEN $1 = 'new' THEN NULL
                 WHEN $1 IN ('read', 'archived') THEN COALESCE(read_at, CURRENT_TIMESTAMP)
                 ELSE read_at
             END,
             archived_at = CASE
                 WHEN $1 = 'archived' THEN COALESCE(archived_at, CURRENT_TIMESTAMP)
                 ELSE NULL
             END,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [status, messageId]
    );

    return rows[0] ?? null;
}

export async function deleteContactMessage(messageId: number) {
    const { rows } = await query<{ id: number }>(
        'DELETE FROM contact_messages WHERE id = $1 RETURNING id',
        [messageId]
    );

    return rows[0] ?? null;
}
