import crypto from 'node:crypto';
import {
    countContactMessages,
    countUnreadContactMessages,
    deleteContactMessage,
    findDuplicateContactMessage,
    insertContactMessage,
    listContactMessages,
    updateContactMessageStatus,
    type ContactMessageRow,
} from '@/server/repositories/contactMessages.repository';
import type {
    ContactMessageStatus,
    ListContactMessagesQuery,
    SubmitContactMessageInput,
} from '@/server/validators/contactMessages';

export class ContactMessagesDomainError extends Error {
    statusCode: number;
    code: string;

    constructor(message: string, statusCode: number, code: string) {
        super(message);
        this.name = 'ContactMessagesDomainError';
        this.statusCode = statusCode;
        this.code = code;
    }
}

function toClientMessage(row: ContactMessageRow) {
    return {
        id: row.id,
        name: row.name,
        email: row.email,
        subject: row.subject,
        message: row.message,
        status: row.status,
        createdAt: row.created_at.toISOString(),
        updatedAt: row.updated_at.toISOString(),
        readAt: row.read_at?.toISOString() ?? null,
        archivedAt: row.archived_at?.toISOString() ?? null,
    };
}

function buildSubmissionHash(input: SubmitContactMessageInput) {
    return crypto
        .createHash('sha256')
        .update([input.name, input.email, input.subject, input.message].join('|'))
        .digest('hex');
}

function resolveSortColumn(sortBy: ListContactMessagesQuery['sortBy']) {
    switch (sortBy) {
        case 'name':
            return 'name';
        case 'email':
            return 'email';
        case 'subject':
            return 'subject';
        case 'status':
            return 'status';
        case 'createdAt':
        default:
            return 'created_at';
    }
}

function resolveExclusiveEndDate(date?: string) {
    if (!date) {
        return undefined;
    }

    const parsed = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
        return undefined;
    }

    parsed.setUTCDate(parsed.getUTCDate() + 1);
    return parsed.toISOString();
}

export async function submitContactMessage(
    input: SubmitContactMessageInput,
    context: { ipAddress: string | null; userAgent: string | null }
) {
    const submissionHash = buildSubmissionHash(input);
    const duplicateThreshold = new Date(Date.now() - 5 * 60_000).toISOString();

    const duplicate = await findDuplicateContactMessage(submissionHash, duplicateThreshold);
    if (duplicate) {
        throw new ContactMessagesDomainError(
            'A matching message was already submitted recently',
            409,
            'duplicate_submission'
        );
    }

    const created = await insertContactMessage({
        name: input.name,
        email: input.email,
        subject: input.subject,
        message: input.message,
        submissionHash,
        ipAddress: context.ipAddress,
        userAgent: context.userAgent,
    });

    if (!created) {
        throw new ContactMessagesDomainError(
            'Unable to save contact message',
            503,
            'service_unavailable'
        );
    }

    return toClientMessage(created);
}

export async function listClientMessages(input: ListContactMessagesQuery) {
    const page = input.page;
    const limit = input.limit;
    const offset = (page - 1) * limit;
    const toExclusive = resolveExclusiveEndDate(input.to);

    const [items, total, unreadCount] = await Promise.all([
        listContactMessages({
            search: input.search,
            status: input.status,
            from: input.from,
            toExclusive,
            sortColumn: resolveSortColumn(input.sortBy),
            sortOrder: input.sortOrder,
            limit,
            offset,
        }),
        countContactMessages({
            search: input.search,
            status: input.status,
            from: input.from,
            toExclusive,
        }),
        countUnreadContactMessages(),
    ]);

    return {
        items: items.map(toClientMessage),
        unreadCount,
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
    };
}

export async function countUnreadClientMessages() {
    return countUnreadContactMessages();
}

export async function changeClientMessageStatus(messageId: number, status: ContactMessageStatus) {
    const updated = await updateContactMessageStatus(messageId, status);
    if (!updated) {
        throw new ContactMessagesDomainError('Message not found', 404, 'not_found');
    }

    return toClientMessage(updated);
}

export async function removeClientMessage(messageId: number) {
    const deleted = await deleteContactMessage(messageId);
    if (!deleted) {
        throw new ContactMessagesDomainError('Message not found', 404, 'not_found');
    }

    return deleted.id;
}
