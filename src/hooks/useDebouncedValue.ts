import { useState, useEffect, useRef, useCallback, useDeferredValue } from 'react';

/**
 * Debounce a rapidly-changing value (e.g. search input).
 * Uses React 19 `useDeferredValue` for the deferred render and a
 * classic timer for the network/filter delay.
 *
 * @param value - The raw input value
 * @param delay - Debounce delay in ms (default 300)
 * @returns The debounced value
 */
export function useDebouncedValue<T>(value: T, delay = 300): T {
    const [debouncedValue, setDebouncedValue] = useState(value);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        timerRef.current = setTimeout(() => {
            setDebouncedValue(value);
        }, delay);

        return () => {
            if (timerRef.current) {
                clearTimeout(timerRef.current);
            }
        };
    }, [value, delay]);

    return debouncedValue;
}

/**
 * Debounce a callback function. The returned function is stable across
 * renders and will only invoke the latest version of `callback`
 * after `delay` ms of inactivity.
 *
 * @param callback - The function to debounce
 * @param delay - Debounce delay in ms (default 300)
 * @returns A stable debounced callback and a cancel function
 */
export function useDebouncedCallback<T extends (...args: unknown[]) => void>(
    callback: T,
    delay = 300
): { debouncedFn: (...args: Parameters<T>) => void; cancel: () => void } {
    const callbackRef = useRef(callback);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    callbackRef.current = callback;

    const cancel = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const debouncedFn = useCallback(
        (...args: Parameters<T>) => {
            cancel();
            timerRef.current = setTimeout(() => {
                callbackRef.current(...args);
            }, delay);
        },
        [delay, cancel]
    );

    useEffect(() => cancel, [cancel]);

    return { debouncedFn, cancel };
}

/**
 * Combines `useDeferredValue` (React 19 concurrent) with a classic
 * debounce to get the best of both worlds: the UI stays responsive
 * while expensive re-renders are deferred AND the value settles.
 */
export function useDeferredDebouncedValue<T>(value: T, delay = 200): T {
    const debounced = useDebouncedValue(value, delay);
    return useDeferredValue(debounced);
}
