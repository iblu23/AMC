import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CircuitBreaker, CircuitOpenError } from '../circuit-breaker';

const succeed = async () => 'ok';
const fail = async () => {
    throw new Error('downstream failure');
};

describe('CircuitBreaker', () => {
    let cb: CircuitBreaker;

    beforeEach(() => {
        cb = new CircuitBreaker({
            failureThreshold: 3,
            successThreshold: 2,
            recoveryTimeoutMs: 100,
            name: 'test',
        });
    });

    it('starts CLOSED and executes successfully', async () => {
        expect(cb.currentState).toBe('CLOSED');
        await expect(cb.execute(succeed)).resolves.toBe('ok');
        expect(cb.currentState).toBe('CLOSED');
    });

    it('stays CLOSED after fewer failures than threshold', async () => {
        await expect(cb.execute(fail)).rejects.toThrow('downstream failure');
        await expect(cb.execute(fail)).rejects.toThrow('downstream failure');
        expect(cb.currentState).toBe('CLOSED');
    });

    it('transitions to OPEN after reaching the failure threshold', async () => {
        for (let i = 0; i < 3; i++) {
            await expect(cb.execute(fail)).rejects.toThrow();
        }
        expect(cb.currentState).toBe('OPEN');
    });

    it('throws CircuitOpenError immediately when OPEN', async () => {
        for (let i = 0; i < 3; i++) await expect(cb.execute(fail)).rejects.toThrow();

        await expect(cb.execute(succeed)).rejects.toBeInstanceOf(CircuitOpenError);
    });

    it('calls onOpen callback when circuit is open', async () => {
        for (let i = 0; i < 3; i++) await expect(cb.execute(fail)).rejects.toThrow();

        const onOpen = vi.fn();
        await expect(cb.execute(succeed, onOpen)).rejects.toBeInstanceOf(CircuitOpenError);
        expect(onOpen).toHaveBeenCalledOnce();
    });

    it('transitions to HALF_OPEN after recovery timeout', async () => {
        for (let i = 0; i < 3; i++) await expect(cb.execute(fail)).rejects.toThrow();
        expect(cb.currentState).toBe('OPEN');

        // Wait for recovery timeout (100 ms)
        await new Promise((r) => setTimeout(r, 110));

        // Next call enters HALF_OPEN and succeeds
        await expect(cb.execute(succeed)).resolves.toBe('ok');
        expect(cb.currentState).toBe('HALF_OPEN');
    });

    it('closes after enough consecutive successes in HALF_OPEN', async () => {
        for (let i = 0; i < 3; i++) await expect(cb.execute(fail)).rejects.toThrow();
        await new Promise((r) => setTimeout(r, 110));

        await cb.execute(succeed); // first success → HALF_OPEN
        await cb.execute(succeed); // second success → CLOSED
        expect(cb.currentState).toBe('CLOSED');
    });

    it('goes back to OPEN if a HALF_OPEN probe fails', async () => {
        for (let i = 0; i < 3; i++) await expect(cb.execute(fail)).rejects.toThrow();
        await new Promise((r) => setTimeout(r, 110));

        await expect(cb.execute(fail)).rejects.toThrow('downstream failure');
        expect(cb.currentState).toBe('OPEN');
    });

    it('reset() restores CLOSED state', async () => {
        for (let i = 0; i < 3; i++) await expect(cb.execute(fail)).rejects.toThrow();
        expect(cb.currentState).toBe('OPEN');

        cb.reset();
        expect(cb.currentState).toBe('CLOSED');
        await expect(cb.execute(succeed)).resolves.toBe('ok');
    });
});
