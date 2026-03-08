import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

export const MAX_BATCH_UPLOAD_FILES = 100;

export type BatchUploadItemStatus = 'queued' | 'uploading' | 'success' | 'error';

export interface BatchUploadItem<TUploadResult> {
    id: string;
    file: File;
    fileName: string;
    progress: number;
    status: BatchUploadItemStatus;
    errorMessage?: string;
    canRetry: boolean;
    attemptCount: number;
    result?: TUploadResult;
}

export interface BatchUploadSummary<TUploadResult> {
    total: number;
    successful: number;
    failed: number;
    completed: number;
    results: TUploadResult[];
    failedFiles: Array<{
        fileName: string;
        errorMessage: string;
        canRetry: boolean;
    }>;
}

export interface BatchUploadStats {
    total: number;
    successful: number;
    failed: number;
    completed: number;
    uploading: number;
    queued: number;
    remaining: number;
    retryableFailed: number;
    percentage: number;
    currentFileName: string | null;
}

interface UseBatchUploadOptions<TUploadResult> {
    uploadFile: (file: File, onProgress: (progress: number) => void) => Promise<TUploadResult>;
    getErrorMessage?: (error: unknown) => string;
    validateFile?: (file: File) => string | null;
    maxFiles?: number;
}

function createUploadItemId(file: File, index: number) {
    return `${file.name}-${file.size}-${file.lastModified}-${index}`;
}

export function summarizeBatchUploadItems<TUploadResult>(
    items: BatchUploadItem<TUploadResult>[]
): BatchUploadSummary<TUploadResult> {
    const successfulItems = items.filter((item) => item.status === 'success');
    const failedItems = items.filter((item) => item.status === 'error');

    return {
        total: items.length,
        successful: successfulItems.length,
        failed: failedItems.length,
        completed: successfulItems.length + failedItems.length,
        results: successfulItems
            .map((item) => item.result)
            .filter((result): result is TUploadResult => result !== undefined),
        failedFiles: failedItems.map((item) => ({
            fileName: item.fileName,
            errorMessage: item.errorMessage ?? 'Upload failed',
            canRetry: item.canRetry,
        })),
    };
}

export function getBatchUploadStats<TUploadResult>(
    items: BatchUploadItem<TUploadResult>[]
): BatchUploadStats {
    const successful = items.filter((item) => item.status === 'success').length;
    const failed = items.filter((item) => item.status === 'error').length;
    const uploadingItems = items.filter((item) => item.status === 'uploading');
    const queued = items.filter((item) => item.status === 'queued').length;
    const retryableFailed = items.filter((item) => item.status === 'error' && item.canRetry).length;
    const completed = successful + failed;
    const currentItem = uploadingItems[0];
    const currentProgressFraction = currentItem ? currentItem.progress / 100 : 0;
    const percentage =
        items.length === 0
            ? 0
            : Math.min(
                  100,
                  Math.round(((completed + currentProgressFraction) / items.length) * 100)
              );

    return {
        total: items.length,
        successful,
        failed,
        completed,
        uploading: uploadingItems.length,
        queued,
        remaining: Math.max(0, items.length - completed - uploadingItems.length),
        retryableFailed,
        percentage,
        currentFileName: currentItem?.fileName ?? null,
    };
}

function defaultErrorMessage(error: unknown) {
    if (error instanceof Error) {
        const message = error.message.replace(/^\d+\s+/, '').trim();
        if (message.length > 0) {
            return message;
        }
    }

    return 'Upload failed';
}

export function useBatchUpload<TUploadResult>({
    uploadFile,
    getErrorMessage = defaultErrorMessage,
    validateFile,
    maxFiles = MAX_BATCH_UPLOAD_FILES,
}: UseBatchUploadOptions<TUploadResult>) {
    const [items, setItems] = useState<BatchUploadItem<TUploadResult>[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const itemsRef = useRef<BatchUploadItem<TUploadResult>[]>([]);
    const isUploadingRef = useRef(false);

    useEffect(() => {
        itemsRef.current = items;
    }, [items]);

    const setUploadingState = useCallback((value: boolean) => {
        isUploadingRef.current = value;
        setIsUploading(value);
    }, []);

    const commitItems = useCallback(
        (
            next:
                | BatchUploadItem<TUploadResult>[]
                | ((previous: BatchUploadItem<TUploadResult>[]) => BatchUploadItem<TUploadResult>[])
        ) => {
            const resolved = typeof next === 'function' ? next(itemsRef.current) : next;
            itemsRef.current = resolved;
            setItems(resolved);
        },
        []
    );

    const processItemIds = useCallback(
        async (itemIds: string[]) => {
            if (itemIds.length === 0) {
                return summarizeBatchUploadItems(itemsRef.current);
            }

            setUploadingState(true);

            try {
                for (const itemId of itemIds) {
                    const currentItem = itemsRef.current.find((item) => item.id === itemId);
                    if (!currentItem) {
                        continue;
                    }

                    commitItems((previous) =>
                        previous.map((item) =>
                            item.id === itemId
                                ? {
                                      ...item,
                                      status: 'uploading',
                                      progress: 0,
                                      errorMessage: undefined,
                                      canRetry: false,
                                      attemptCount: item.attemptCount + 1,
                                  }
                                : item
                        )
                    );

                    try {
                        const result = await uploadFile(currentItem.file, (progress) => {
                            commitItems((previous) =>
                                previous.map((item) =>
                                    item.id === itemId
                                        ? {
                                              ...item,
                                              status: 'uploading',
                                              progress: Math.min(
                                                  100,
                                                  Math.max(0, Math.round(progress))
                                              ),
                                          }
                                        : item
                                )
                            );
                        });

                        commitItems((previous) =>
                            previous.map((item) =>
                                item.id === itemId
                                    ? {
                                          ...item,
                                          status: 'success',
                                          progress: 100,
                                          result,
                                          errorMessage: undefined,
                                          canRetry: false,
                                      }
                                    : item
                            )
                        );
                    } catch (error) {
                        const errorMessage = getErrorMessage(error);

                        commitItems((previous) =>
                            previous.map((item) =>
                                item.id === itemId
                                    ? {
                                          ...item,
                                          status: 'error',
                                          errorMessage,
                                          canRetry: true,
                                      }
                                    : item
                            )
                        );
                    }
                }

                return summarizeBatchUploadItems(itemsRef.current);
            } finally {
                setUploadingState(false);
            }
        },
        [commitItems, getErrorMessage, setUploadingState, uploadFile]
    );

    const startUpload = useCallback(
        async (files: File[]) => {
            if (isUploadingRef.current) {
                throw new Error('Upload is already in progress');
            }

            if (files.length === 0) {
                throw new Error('Nie wybrano plików do przesłania');
            }

            if (files.length > maxFiles) {
                throw new Error(`Możesz przesłać maksymalnie ${maxFiles} plików jednocześnie`);
            }

            const nextItems = files.map<BatchUploadItem<TUploadResult>>((file, index) => {
                const validationMessage = validateFile?.(file) ?? null;

                return {
                    id: createUploadItemId(file, index),
                    file,
                    fileName: file.name,
                    progress: 0,
                    status: validationMessage ? 'error' : 'queued',
                    errorMessage: validationMessage ?? undefined,
                    canRetry: false,
                    attemptCount: 0,
                };
            });

            commitItems(nextItems);

            const queuedItemIds = nextItems
                .filter((item) => item.status === 'queued')
                .map((item) => item.id);

            return processItemIds(queuedItemIds);
        },
        [commitItems, maxFiles, processItemIds, validateFile]
    );

    const retryFailed = useCallback(async () => {
        if (isUploadingRef.current) {
            throw new Error('Upload is already in progress');
        }

        const retryableItemIds = itemsRef.current
            .filter((item) => item.status === 'error' && item.canRetry)
            .map((item) => item.id);

        if (retryableItemIds.length === 0) {
            return summarizeBatchUploadItems(itemsRef.current);
        }

        commitItems((previous) =>
            previous.map((item) =>
                retryableItemIds.includes(item.id)
                    ? {
                          ...item,
                          status: 'queued',
                          progress: 0,
                          errorMessage: undefined,
                          canRetry: false,
                      }
                    : item
            )
        );

        return processItemIds(retryableItemIds);
    }, [commitItems, processItemIds]);

    const reset = useCallback(() => {
        if (isUploadingRef.current) {
            return;
        }

        commitItems([]);
    }, [commitItems]);

    const stats = useMemo(() => getBatchUploadStats(items), [items]);
    const summary = useMemo(() => summarizeBatchUploadItems(items), [items]);

    return {
        items,
        isUploading,
        stats,
        summary,
        hasFailures: summary.failed > 0,
        retryFailed,
        reset,
        startUpload,
    };
}
