import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useBatchUpload } from '../useBatchUpload';

function createImageFile(name: string, size = 8) {
    return new File([new Uint8Array(size)], name, {
        type: 'image/png',
        lastModified: 1_700_000_000_000,
    });
}

describe('useBatchUpload', () => {
    it('marks invalid files as failed while uploading valid files', async () => {
        const uploader = vi.fn(async (file: File, onProgress: (progress: number) => void) => {
            onProgress(45);
            onProgress(100);
            return { name: file.name };
        });

        const { result } = renderHook(() =>
            useBatchUpload<{ name: string }>({
                uploadFile: uploader,
                validateFile: (file) =>
                    file.name === 'too-big.png' ? 'Plik too-big.png przekracza limit 25MB' : null,
                getErrorMessage: (error) =>
                    error instanceof Error ? error.message : 'Upload failed',
            })
        );

        const validFile = createImageFile('valid.png');
        const invalidFile = createImageFile('too-big.png');

        let summary;
        await act(async () => {
            summary = await result.current.startUpload([validFile, invalidFile]);
        });

        expect(uploader).toHaveBeenCalledTimes(1);
        expect(summary).toMatchObject({ successful: 1, failed: 1, total: 2 });
        expect(
            result.current.items.map((item) => [item.fileName, item.status, item.canRetry])
        ).toEqual([
            ['valid.png', 'success', false],
            ['too-big.png', 'error', false],
        ]);
        expect(result.current.stats.percentage).toBe(100);
        expect(result.current.summary.failedFiles).toEqual([
            {
                fileName: 'too-big.png',
                errorMessage: 'Plik too-big.png przekracza limit 25MB',
                canRetry: false,
            },
        ]);
    });

    it('retries only retryable failed files without re-uploading successful ones', async () => {
        const uploader = vi
            .fn<(file: File, onProgress: (progress: number) => void) => Promise<{ name: string }>>()
            .mockImplementationOnce(async (file, onProgress) => {
                onProgress(100);
                return { name: file.name };
            })
            .mockImplementationOnce(async () => {
                throw new Error('Network issue');
            })
            .mockImplementationOnce(async (file, onProgress) => {
                onProgress(100);
                return { name: file.name };
            });

        const { result } = renderHook(() =>
            useBatchUpload<{ name: string }>({
                uploadFile: uploader,
                getErrorMessage: (error) =>
                    error instanceof Error ? error.message : 'Upload failed',
            })
        );

        const stableFile = createImageFile('stable.png');
        const flakyFile = createImageFile('flaky.png');

        await act(async () => {
            await result.current.startUpload([stableFile, flakyFile]);
        });

        expect(uploader).toHaveBeenCalledTimes(2);
        expect(result.current.summary).toMatchObject({ successful: 1, failed: 1, total: 2 });
        expect(result.current.stats.retryableFailed).toBe(1);
        expect(result.current.items.find((item) => item.fileName === 'flaky.png')?.canRetry).toBe(
            true
        );

        await act(async () => {
            await result.current.retryFailed();
        });

        expect(uploader).toHaveBeenCalledTimes(3);
        expect(result.current.summary).toMatchObject({ successful: 2, failed: 0, total: 2 });
        expect(
            result.current.items.map((item) => [item.fileName, item.attemptCount, item.status])
        ).toEqual([
            ['stable.png', 1, 'success'],
            ['flaky.png', 2, 'success'],
        ]);
    });
});
