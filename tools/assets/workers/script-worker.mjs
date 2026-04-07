import { createWorker } from './base-worker.mjs';

export function createScriptWorker(extensions) {
    return createWorker({
        type: 'script',
        extensions,
        transform: (content) => content,
    });
}
