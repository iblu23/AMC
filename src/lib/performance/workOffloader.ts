/**
 * Work Offloader — Main Thread Distribution
 *
 * Distributes heavy computational work to Web Workers where possible,
 * falling back to chunked main-thread execution with yielding.
 *
 * @see AMC 21-System Mesh — System 10 (CWV Optimizer)
 */

import { yieldToMain } from './mainThreadScheduler';

type OffloadTaskType = 'JSON_PARSE' | 'JSON_STRINGIFY' | 'SORT' | 'FILTER' | 'IMAGE_ANALYZE';

interface OffloadRequest {
    id: string;
    type: OffloadTaskType;
    data: unknown;
}

interface OffloadResponse {
    id: string;
    result?: unknown;
    error?: string;
}

// Inline worker script for safe blob URL creation
const WORKER_SCRIPT = `
self.onmessage = (e: MessageEvent<OffloadRequest>) => {
    const { id, type, data } = e.data;
    
    try {
        let result: unknown;
        
        switch (type) {
            case 'JSON_PARSE':
                result = JSON.parse(data as string);
                break;
            case 'JSON_STRINGIFY':
                result = JSON.stringify(data);
                break;
            case 'SORT':
                result = (data as unknown[]).slice().sort((a, b) => {
                    if (typeof a === 'number' && typeof b === 'number') {
                        return a - b;
                    }
                    return String(a).localeCompare(String(b));
                });
                break;
            case 'FILTER':
                result = (data as { items: unknown[]; predicate: string }).items.filter(
                    new Function('item', 'return ' + (data as { predicate: string }).predicate)
                );
                break;
            case 'IMAGE_ANALYZE':
                // Basic image metadata analysis
                result = analyzeImageMetadata(data as ArrayBuffer);
                break;
            default:
                throw new Error('Unknown task type: ' + type);
        }
        
        self.postMessage({ id, result } as OffloadResponse);
    } catch (err) {
        self.postMessage({ 
            id, 
            error: err instanceof Error ? err.message : String(err) 
        } as OffloadResponse);
    }
};

function analyzeImageMetadata(buffer: ArrayBuffer): {
    size: number;
    isJPEG: boolean;
    isPNG: boolean;
    isWebP: boolean;
    width?: number;
    height?: number;
} {
    const bytes = new Uint8Array(buffer.slice(0, 64));
    
    // Check magic bytes
    const isJPEG = bytes[0] === 0xFF && bytes[1] === 0xD8;
    const isPNG = bytes[0] === 0x89 && bytes[1] === 0x50;
    const isWebP = bytes[8] === 0x57 && bytes[9] === 0x45;
    
    return {
        size: buffer.byteLength,
        isJPEG,
        isPNG,
        isWebP,
    };
}
`;

class WorkOffloader {
    private worker: Worker | null = null;
    private pendingTasks = new Map<string, { resolve: (value: unknown) => void; reject: (reason: Error) => void }>();

    constructor() {
        if (typeof Worker !== 'undefined' && typeof Blob !== 'undefined') {
            try {
                const blob = new Blob([WORKER_SCRIPT], { type: 'application/javascript' });
                const workerUrl = URL.createObjectURL(blob);
                this.worker = new Worker(workerUrl);
                this.worker.onmessage = this.handleMessage.bind(this);
                this.worker.onerror = this.handleError.bind(this);
            } catch {
                // Worker creation failed, fallback to main thread
                this.worker = null;
            }
        }
    }

    private handleMessage(e: MessageEvent<OffloadResponse>): void {
        const { id, result, error } = e.data;
        const task = this.pendingTasks.get(id);

        if (task) {
            this.pendingTasks.delete(id);
            if (error) {
                task.reject(new Error(error));
            } else {
                task.resolve(result);
            }
        }
    }

    private handleError(e: ErrorEvent): void {
        // Reject all pending tasks on worker error
        this.pendingTasks.forEach((task) => {
            task.reject(new Error(e.message || 'Worker error'));
        });
        this.pendingTasks.clear();
    }

    /**
     * Offload a task to worker or fallback to main thread with yielding
     */
    async offload<T>(type: OffloadTaskType, data: unknown): Promise<T> {
        // Use worker if available
        if (this.worker) {
            const id = Math.random().toString(36).slice(2);

            return new Promise<T>((resolve, reject) => {
                this.pendingTasks.set(id, { resolve: resolve as (value: unknown) => void, reject });
                this.worker!.postMessage({ id, type, data } as OffloadRequest);
            });
        }

        // Fallback: main thread with yielding
        await yieldToMain('background');

        // Execute synchronously on main thread
        switch (type) {
            case 'JSON_PARSE':
                return JSON.parse(data as string) as T;
            case 'JSON_STRINGIFY':
                return JSON.stringify(data) as T;
            case 'SORT':
                return (data as unknown[])
                    .slice()
                    .sort((a, b) => {
                        if (typeof a === 'number' && typeof b === 'number') {
                            return a - b;
                        }
                        return String(a).localeCompare(String(b));
                    }) as T;
            default:
                throw new Error(`Fallback not implemented for task type: ${type}`);
        }
    }

    /**
     * Process array items in chunks with yielding
     */
    async processChunked<T, R>({
        items,
        processor,
        chunkSize = 100,
    }: {
        items: T[];
        processor: (item: T) => R;
        chunkSize?: number;
    }): Promise<R[]> {
        const results: R[] = [];

        for (let i = 0; i < items.length; i += chunkSize) {
            const chunk = items.slice(i, i + chunkSize);

            // Process chunk
            for (const item of chunk) {
                results.push(processor(item));
            }

            // Yield after each chunk
            if (i + chunkSize < items.length) {
                await yieldToMain('background');
            }
        }

        return results;
    }

    /**
     * Dispose the worker and clean up
     */
    dispose(): void {
        if (this.worker) {
            this.worker.terminate();
            this.worker = null;
        }
        this.pendingTasks.clear();
    }
}

// Singleton instance
let offloaderInstance: WorkOffloader | null = null;

export function getWorkOffloader(): WorkOffloader {
    if (!offloaderInstance) {
        offloaderInstance = new WorkOffloader();
    }
    return offloaderInstance;
}

export function disposeWorkOffloader(): void {
    offloaderInstance?.dispose();
    offloaderInstance = null;
}

// Convenience functions
export async function offloadJSONParse<T>(json: string): Promise<T> {
    return getWorkOffloader().offload<T>('JSON_PARSE', json);
}

export async function offloadJSONStringify(data: unknown): Promise<string> {
    return getWorkOffloader().offload<string>('JSON_STRINGIFY', data);
}

export async function offloadSort<T>(items: T[]): Promise<T[]> {
    return getWorkOffloader().offload<T[]>('SORT', items);
}

export async function processChunked<T, R>(
    items: T[],
    processor: (item: T) => R,
    chunkSize?: number
): Promise<R[]> {
    return getWorkOffloader().processChunked({ items, processor, chunkSize });
}
