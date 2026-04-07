import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const sendMock = vi.fn();

vi.mock('@aws-sdk/client-s3', () => {
    class PutObjectCommand {
        input: Record<string, unknown>;

        constructor(input: Record<string, unknown>) {
            this.input = input;
        }
    }

    class S3Client {
        send = sendMock;
    }

    return {
        PutObjectCommand,
        S3Client,
    };
});

import { processUploadedImage } from '../imageUploadProcessing';

describe('processUploadedImage', () => {
    const originalEnv = process.env;

    beforeEach(() => {
        process.env = {
            ...originalEnv,
            R2_ACCOUNT_ID: 'acct',
            R2_ACCESS_KEY_ID: 'key',
            R2_SECRET_ACCESS_KEY: 'secret',
            R2_BUCKET: 'bucket',
            R2_PUBLIC_URL: 'https://cdn.example.com',
            R2_MEDIA_PREFIX: 'uploads/optimized',
        };
        sendMock.mockResolvedValue({});
    });

    afterEach(() => {
        process.env = { ...originalEnv };
        sendMock.mockReset();
        vi.restoreAllMocks();
    });

    it('stores the original asset using the detected MIME type when the browser declares the wrong one', async () => {
        vi.spyOn(Date, 'now').mockReturnValue(1_700_000_000_000);
        vi.spyOn(crypto, 'randomUUID').mockReturnValue('12345678-1234-5678-90ab-1234567890ab');

        const jpegBuffer = await sharp({
            create: {
                width: 12,
                height: 8,
                channels: 3,
                background: { r: 220, g: 32, b: 32 },
            },
        })
            .jpeg()
            .toBuffer();

        const file = new File([new Uint8Array(jpegBuffer)], 'portrait.png', {
            type: 'image/png',
        });

        const result = await processUploadedImage(file);

        expect(result.mimeType).toBe('image/jpeg');
        expect(result.filename).toBe('portrait-1700000000000-12345678.jpg');
        expect(result.width).toBe(12);
        expect(result.height).toBe(8);
        expect(sendMock).toHaveBeenCalledTimes(4);

        const uploadCommands = sendMock.mock.calls.map(([command]) => command.input);
        expect(uploadCommands[0].ContentType).toBe('image/jpeg');
        expect(uploadCommands[0].Key).toBe('uploads/optimized/portrait-1700000000000-12345678.jpg');
        expect(uploadCommands[1].ContentType).toBe('image/webp');
        expect(uploadCommands[2].ContentType).toBe('image/avif');
        expect(uploadCommands[3].ContentType).toBe('image/webp');
    });
});
