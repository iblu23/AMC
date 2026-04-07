/**
 * useOptimisticMutation
 *
 * Wraps an async mutation with optimistic local-state updates.
 * The UI reflects the change immediately; on failure the previous
 * state is restored and an optional onError callback is called.
 *
 * Usage:
 *   const { mutate, isPending } = useOptimisticMutation({
 *     mutationFn: (data) => adminApi.addPatientCommunication(patientId, data),
 *     optimisticUpdate: (current, variables) => [variables as T, ...current],
 *     onSettled: (result) => setItems(result),
 *   });
 */

import { useState, useCallback, useRef, useTransition } from 'react';

export interface UseOptimisticMutationOptions<TData, TVariables> {
    /** The async function that performs the real mutation */
    mutationFn: (variables: TVariables) => Promise<TData>;
    /** Return the new optimistic state given current items and variables */
    optimisticUpdate: (current: TData, variables: TVariables) => TData;
    /** Called with the real server result (success) or the rollback snapshot (error) */
    onSettled: (data: TData) => void;
    /** Called after a failed mutation — receives the error */
    onError?: (error: unknown) => void;
    /** Called after a successful mutation with the real server data */
    onSuccess?: (data: TData) => void;
}

export interface UseOptimisticMutationResult<TData, TVariables> {
    mutate: (current: TData, variables: TVariables) => void;
    isPending: boolean;
    isTransitionPending: boolean;
    error: unknown | null;
    reset: () => void;
}

export function useOptimisticMutation<TData, TVariables>(
    options: UseOptimisticMutationOptions<TData, TVariables>
): UseOptimisticMutationResult<TData, TVariables> {
    const { mutationFn, optimisticUpdate, onSettled, onError, onSuccess } = options;
    const [isPending, setIsPending] = useState(false);
    const [error, setError] = useState<unknown>(null);
    const [isTransitionPending, startTransition] = useTransition();

    // Track the latest in-flight request so stale responses are discarded
    const requestRef = useRef<symbol | null>(null);

    const mutate = useCallback(
        (current: TData, variables: TVariables) => {
            const requestId = Symbol();
            requestRef.current = requestId;

            setError(null);
            setIsPending(true);

            // Apply optimistic update immediately — zero perceived latency
            const optimistic = optimisticUpdate(current, variables);
            startTransition(() => {
                onSettled(optimistic);
            });

            mutationFn(variables)
                .then((serverData) => {
                    if (requestRef.current !== requestId) return; // stale — discard
                    setIsPending(false);
                    startTransition(() => {
                        onSettled(serverData);
                    });
                    onSuccess?.(serverData);
                })
                .catch((err: unknown) => {
                    if (requestRef.current !== requestId) return;
                    setIsPending(false);
                    setError(err);
                    // Roll back to the pre-optimistic snapshot
                    startTransition(() => {
                        onSettled(current);
                    });
                    onError?.(err);
                });
        },
        [mutationFn, optimisticUpdate, onSettled, onError, onSuccess, startTransition]
    );

    const reset = useCallback(() => {
        setError(null);
        setIsPending(false);
    }, []);

    return { mutate, isPending, isTransitionPending, error, reset };
}
