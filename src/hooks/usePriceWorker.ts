'use client';

import { useEffect, useRef } from 'react';
import type {
    WorkerCategory,
    PriceWorkerResponse,
    IndexBuildEntry,
} from '@/workers/priceCalculation.worker';

type PendingResolve = (value: unknown) => void;
type ProgressCallback = (payload: { processed: number; total: number }) => void;

interface PendingRequest {
    resolve: PendingResolve;
    onChunk?: (chunk: unknown) => void;
    onProgress?: ProgressCallback;
}

export interface PriceWorkerHandle {
    buildUnified(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        prices: any[],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        doctors: any[],
        options?: {
            onChunk?: (chunk: WorkerCategory[]) => void;
            onProgress?: ProgressCallback;
        }
    ): Promise<WorkerCategory[]>;
    search(indexEntries: Array<[number, string]>, tokens: string[]): Promise<number[]>;
    /** Normalize procedure text candidates off-thread; returns Array<[procedureId, normalizedText]>. */
    buildSearchIndex(
        entries: IndexBuildEntry[],
        options?: {
            onChunk?: (chunk: Array<[number, string]>) => void;
            onProgress?: ProgressCallback;
        }
    ): Promise<Array<[number, string]>>;
}

export function usePriceWorker(): PriceWorkerHandle {
    const workerRef = useRef<Worker | null>(null);
    const pendingRef = useRef<Map<string, PendingRequest>>(new Map());
    const counterRef = useRef(0);

    useEffect(() => {
        let worker: Worker;
        try {
            worker = new Worker(
                new URL('../workers/priceCalculation.worker.ts', import.meta.url),
                { type: 'module' }
            );
        } catch {
            // Workers not supported in this environment (e.g. SSR fallback)
            return;
        }

        worker.onmessage = (e: MessageEvent<PriceWorkerResponse>) => {
            const { type, id } = e.data;
            const pending = pendingRef.current.get(id);
            if (!pending) return;

            if (type === 'UNIFIED_CHUNK') {
                pending.onChunk?.(e.data.chunk);
                pending.onProgress?.({ processed: e.data.processed, total: e.data.total });
                return;
            }
            if (type === 'INDEX_CHUNK') {
                pending.onChunk?.(e.data.chunk);
                pending.onProgress?.({ processed: e.data.processed, total: e.data.total });
                return;
            }

            pendingRef.current.delete(id);
            if (type === 'UNIFIED_READY') pending.resolve(e.data.categories);
            else if (type === 'SEARCH_RESULT') pending.resolve(e.data.matchingIds);
            else if (type === 'INDEX_READY') pending.resolve(e.data.index);
        };

        worker.onerror = (err) => {
            // Drain all pending promises on worker error so callers don't hang
            for (const pending of pendingRef.current.values()) {
                pending.resolve([]);
            }
            pendingRef.current.clear();
            console.error('[PriceWorker] error', err);
        };

        workerRef.current = worker;

        return () => {
            worker.terminate();
            workerRef.current = null;
            for (const pending of pendingRef.current.values()) {
                pending.resolve([]);
            }
            pendingRef.current.clear();
        };
    }, []);

    const buildUnified = (
        prices: unknown[],
        doctors: unknown[],
        options?: {
            onChunk?: (chunk: WorkerCategory[]) => void;
            onProgress?: ProgressCallback;
        }
    ): Promise<WorkerCategory[]> => {
        const worker = workerRef.current;
        if (!worker) return Promise.resolve([]);

        return new Promise<WorkerCategory[]>((resolve) => {
            const id = String(++counterRef.current);
            pendingRef.current.set(id, {
                resolve: resolve as PendingResolve,
                onChunk: options?.onChunk as ((chunk: unknown) => void) | undefined,
                onProgress: options?.onProgress,
            });
            worker.postMessage({ type: 'BUILD_UNIFIED', id, prices, doctors });
        });
    };

    const search = (
        indexEntries: Array<[number, string]>,
        tokens: string[]
    ): Promise<number[]> => {
        const worker = workerRef.current;
        if (!worker) return Promise.resolve([]);

        return new Promise<number[]>((resolve) => {
            const id = String(++counterRef.current);
            pendingRef.current.set(id, { resolve: resolve as PendingResolve });
            worker.postMessage({ type: 'SEARCH', id, indexEntries, tokens });
        });
    };

    const buildSearchIndex = (
        entries: IndexBuildEntry[],
        options?: {
            onChunk?: (chunk: Array<[number, string]>) => void;
            onProgress?: ProgressCallback;
        }
    ): Promise<Array<[number, string]>> => {
        const worker = workerRef.current;
        if (!worker) return Promise.resolve([]);

        return new Promise<Array<[number, string]>>((resolve) => {
            const id = String(++counterRef.current);
            pendingRef.current.set(id, {
                resolve: resolve as PendingResolve,
                onChunk: options?.onChunk as ((chunk: unknown) => void) | undefined,
                onProgress: options?.onProgress,
            });
            worker.postMessage({ type: 'INDEX_BUILD', id, entries });
        });
    };

    return { buildUnified, search, buildSearchIndex };
}
