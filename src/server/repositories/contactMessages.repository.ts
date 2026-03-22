import { db } from '@/db/drizzle';
import { contactMessages } from '@/db/schema';
import { and, asc, count, desc, eq, gte, ilike, lt, or, sql, type SQL } from 'drizzle-orm';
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

function buildWhereConditions(input: ContactMessageWhereInput): SQL[] {
    const conditions: SQL[] = [];

    if (input.status) {
        conditions.push(eq(contactMessages.status, input.status));
    }

    if (input.search) {
        const pattern = `%${input.search}%`;
        conditions.push(
            or(
                ilike(contactMessages.name, pattern),
                ilike(contactMessages.email, pattern),
                ilike(contactMessages.subject, pattern),
                ilike(contactMessages.message, pattern)
            ) as SQL
        );
    }

    if (input.from) {
        conditions.push(gte(contactMessages.createdAt, new Date(input.from)));
    }

    if (input.toExclusive) {
        conditions.push(lt(contactMessages.createdAt, new Date(input.toExclusive)));
    }

    return conditions;
}

export async function findDuplicateContactMessage(submissionHash: string, createdAfterIso: string) {
    const rows = await db
        .select({ id: contactMessages.id })
        .from(contactMessages)
        .where(
            and(
                eq(contactMessages.submissionHash, submissionHash),
                gte(contactMessages.createdAt, new Date(createdAfterIso))
            )
        )
        .orderBy(desc(contactMessages.createdAt))
        .limit(1);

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
    const rows = await db
        .insert(contactMessages)
        .values({
            name: input.name,
            email: input.email,
            subject: input.subject,
            message: input.message,
            status: 'new',
            submissionHash: input.submissionHash,
            ipAddress: input.ipAddress,
            userAgent: input.userAgent,
            createdAt: sql`CURRENT_TIMESTAMP`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .returning({
            id: contactMessages.id,
            name: contactMessages.name,
            email: contactMessages.email,
            subject: contactMessages.subject,
            message: contactMessages.message,
            status: contactMessages.status,
            submission_hash: contactMessages.submissionHash,
            ip_address: contactMessages.ipAddress,
            user_agent: contactMessages.userAgent,
            read_at: contactMessages.readAt,
            archived_at: contactMessages.archivedAt,
            created_at: contactMessages.createdAt,
            updated_at: contactMessages.updatedAt,
        });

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
    const conditions = buildWhereConditions(input);
    const whereCondition = conditions.length > 0 ? and(...conditions) : undefined;

    const sortDirection = input.sortOrder === 'asc' ? asc : desc;

    const sortColumnExpression =
        input.sortColumn === 'name'
            ? contactMessages.name
            : input.sortColumn === 'email'
              ? contactMessages.email
              : input.sortColumn === 'subject'
                ? contactMessages.subject
                : input.sortColumn === 'status'
                  ? contactMessages.status
                  : contactMessages.createdAt;

    const rows = await db
        .select({
            id: contactMessages.id,
            name: contactMessages.name,
            email: contactMessages.email,
            subject: contactMessages.subject,
            message: contactMessages.message,
            status: contactMessages.status,
            submission_hash: contactMessages.submissionHash,
            ip_address: contactMessages.ipAddress,
            user_agent: contactMessages.userAgent,
            read_at: contactMessages.readAt,
            archived_at: contactMessages.archivedAt,
            created_at: contactMessages.createdAt,
            updated_at: contactMessages.updatedAt,
        })
        .from(contactMessages)
        .where(whereCondition)
        .orderBy(sortDirection(sortColumnExpression), sortDirection(contactMessages.id))
        .limit(input.limit)
        .offset(input.offset);

    return rows as ContactMessageRow[];
}

export async function countContactMessages(input: ContactMessageWhereInput) {
    const conditions = buildWhereConditions(input);
    const whereCondition = conditions.length > 0 ? and(...conditions) : undefined;
    const rows = await db.select({ total: count() }).from(contactMessages).where(whereCondition);

    return Number.parseInt(String(rows[0]?.total ?? '0'), 10);
}

export async function countUnreadContactMessages() {
    const rows = await db
        .select({ total: count() })
        .from(contactMessages)
        .where(eq(contactMessages.status, 'new'));

    return Number.parseInt(String(rows[0]?.total ?? '0'), 10);
}

export async function updateContactMessageStatus(messageId: number, status: ContactMessageStatus) {
    const rows = await db
        .update(contactMessages)
        .set({
            status,
            readAt: sql<Date | null>`CASE
                WHEN ${status} = 'new' THEN NULL
                WHEN ${status} IN ('read', 'archived') THEN COALESCE(${contactMessages.readAt}, CURRENT_TIMESTAMP)
                ELSE ${contactMessages.readAt}
            END`,
            archivedAt: sql<Date | null>`CASE
                WHEN ${status} = 'archived' THEN COALESCE(${contactMessages.archivedAt}, CURRENT_TIMESTAMP)
                ELSE NULL
            END`,
            updatedAt: sql`CURRENT_TIMESTAMP`,
        })
        .where(eq(contactMessages.id, messageId))
        .returning({
            id: contactMessages.id,
            name: contactMessages.name,
            email: contactMessages.email,
            subject: contactMessages.subject,
            message: contactMessages.message,
            status: contactMessages.status,
            submission_hash: contactMessages.submissionHash,
            ip_address: contactMessages.ipAddress,
            user_agent: contactMessages.userAgent,
            read_at: contactMessages.readAt,
            archived_at: contactMessages.archivedAt,
            created_at: contactMessages.createdAt,
            updated_at: contactMessages.updatedAt,
        });

    return rows[0] ?? null;
}

export async function deleteContactMessage(messageId: number) {
    const rows = await db
        .delete(contactMessages)
        .where(eq(contactMessages.id, messageId))
        .returning({ id: contactMessages.id });

    return rows[0] ?? null;
}
