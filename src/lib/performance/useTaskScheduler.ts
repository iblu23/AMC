/**
 * React hook providing access to the shared TaskScheduler instance.
 *
 * Starts the scheduler on mount and disposes on unmount.
 * Returns helpers to schedule prioritized work from components.
 *
 * @example
 * ```tsx
 * const { schedule, scheduleHigh } = useTaskScheduler();
 * const onClick = () => scheduleHigh(() => handleClick());
 * ```
 */

'use client';

import { useEffect, useRef, useMemo } from 'react';
import { TaskScheduler, type TaskPriority } from './taskScheduler';

export interface UseTaskSchedulerReturn {
    /** Schedule a task at a given priority. Returns a task id for cancellation. */
    schedule: (priority: TaskPriority, execute: () => void, label?: string) => number;
    /** Schedule a high-priority task (input, clicks). */
    scheduleHigh: (execute: () => void, label?: string) => number;
    /** Schedule a medium-priority task (animations). */
    scheduleMedium: (execute: () => void, label?: string) => number;
    /** Schedule a low-priority task (analytics). */
    scheduleLow: (execute: () => void, label?: string) => number;
    /** Schedule an idle-priority task (prefetch). */
    scheduleIdle: (execute: () => void, label?: string) => number;
    /** Cancel a task by id. */
    cancel: (taskId: number) => boolean;
}

export function useTaskScheduler(): UseTaskSchedulerReturn {
    const schedulerRef = useRef<TaskScheduler | null>(null);

    useEffect(() => {
        const scheduler = new TaskScheduler();
        schedulerRef.current = scheduler;
        scheduler.start();

        return () => {
            scheduler.dispose();
            schedulerRef.current = null;
        };
    }, []);

    return useMemo<UseTaskSchedulerReturn>(() => {
        const getScheduler = () => schedulerRef.current;

        return {
            schedule(priority, execute, label) {
                return getScheduler()?.schedule(priority, execute, label) ?? -1;
            },
            scheduleHigh(execute, label) {
                return getScheduler()?.schedule('high', execute, label) ?? -1;
            },
            scheduleMedium(execute, label) {
                return getScheduler()?.schedule('medium', execute, label) ?? -1;
            },
            scheduleLow(execute, label) {
                return getScheduler()?.schedule('low', execute, label) ?? -1;
            },
            scheduleIdle(execute, label) {
                return getScheduler()?.schedule('idle', execute, label) ?? -1;
            },
            cancel(taskId) {
                return getScheduler()?.cancel(taskId) ?? false;
            },
        };
    }, []);
}
