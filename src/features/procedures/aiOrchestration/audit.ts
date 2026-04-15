import type { SafeAuditEvent } from './types';

const MAX_EVENTS = 40;

/**
 * In-memory audit ring buffer for the procedure editor session.
 * Do not store raw content — only metadata suitable for GDPR minimization.
 */
export function createProcedureAiAuditBuffer() {
    const events: SafeAuditEvent[] = [];

    return {
        push(event: Omit<SafeAuditEvent, 'ts'> & { ts?: string }) {
            const full: SafeAuditEvent = {
                ...event,
                ts: event.ts ?? new Date().toISOString(),
            };
            events.unshift(full);
            if (events.length > MAX_EVENTS) {
                events.length = MAX_EVENTS;
            }
            return full;
        },
        snapshot(): SafeAuditEvent[] {
            return [...events];
        },
    };
}
