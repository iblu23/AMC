/**
 * Circuit Breaker — Phase 8 RISK-001 mitigation
 *
 * Prevents cascading failures when an integration point has elevated
 * error rates.  State machine: CLOSED → OPEN → HALF_OPEN → CLOSED.
 *
 *  CLOSED    – Normal operation; failures are counted.
 *  OPEN      – Service is unavailable; calls fail fast.
 *  HALF_OPEN – Probe phase; one call is allowed through to test recovery.
 */

export type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

export interface CircuitBreakerOptions {
    /** Number of consecutive failures before opening the circuit. */
    failureThreshold?: number;
    /** Number of consecutive successes to close the circuit from HALF_OPEN. */
    successThreshold?: number;
    /** Milliseconds to wait before transitioning OPEN → HALF_OPEN. */
    recoveryTimeoutMs?: number;
    /** Optional label used in log output. */
    name?: string;
}

export class CircuitBreaker {
    private state: CircuitState = 'CLOSED';
    private consecutiveFailures = 0;
    private consecutiveSuccesses = 0;
    private lastFailureAt = 0;

    private readonly failureThreshold: number;
    private readonly successThreshold: number;
    private readonly recoveryTimeoutMs: number;
    readonly name: string;

    constructor(options: CircuitBreakerOptions = {}) {
        this.failureThreshold = options.failureThreshold ?? 3;
        this.successThreshold = options.successThreshold ?? 2;
        this.recoveryTimeoutMs = options.recoveryTimeoutMs ?? 30_000;
        this.name = options.name ?? 'default';
    }

    /** Current circuit state (read-only snapshot). */
    get currentState(): CircuitState {
        return this.state;
    }

    /**
     * Execute `task` behind the circuit breaker.
     *
     * Throws immediately if the circuit is OPEN and the recovery window has
     * not elapsed.  Transitions state based on outcome.
     */
    async execute<T>(task: () => Promise<T>, onOpen?: () => void): Promise<T> {
        if (this.state === 'OPEN') {
            const elapsed = Date.now() - this.lastFailureAt;
            if (elapsed >= this.recoveryTimeoutMs) {
                this.state = 'HALF_OPEN';
                this.consecutiveSuccesses = 0;
            } else {
                onOpen?.();
                throw new CircuitOpenError(
                    `Circuit "${this.name}" is OPEN — retry after ${Math.ceil((this.recoveryTimeoutMs - elapsed) / 1000)}s`
                );
            }
        }

        try {
            const result = await task();
            this.onSuccess();
            return result;
        } catch (error) {
            this.onFailure();
            throw error;
        }
    }

    /** Force-reset to CLOSED (useful in tests / admin tooling). */
    reset(): void {
        this.state = 'CLOSED';
        this.consecutiveFailures = 0;
        this.consecutiveSuccesses = 0;
        this.lastFailureAt = 0;
    }

    private onSuccess(): void {
        this.consecutiveFailures = 0;
        if (this.state === 'HALF_OPEN') {
            this.consecutiveSuccesses++;
            if (this.consecutiveSuccesses >= this.successThreshold) {
                this.state = 'CLOSED';
                this.consecutiveSuccesses = 0;
            }
        }
    }

    private onFailure(): void {
        this.consecutiveSuccesses = 0;
        this.consecutiveFailures++;
        this.lastFailureAt = Date.now();
        if (this.consecutiveFailures >= this.failureThreshold) {
            this.state = 'OPEN';
        }
    }
}

export class CircuitOpenError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'CircuitOpenError';
    }
}
