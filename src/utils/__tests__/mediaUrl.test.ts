import { describe, expect, it } from 'vitest';
import { resolveMediaUrl, safeMediaSrc } from '@/utils/mediaUrl';

describe('resolveMediaUrl', () => {
    it('returns empty string for blocked schemes', () => {
        const blockedJavascriptUrl = ['java', 'script:alert(1)'].join('');
        expect(resolveMediaUrl(blockedJavascriptUrl)).toBe('');
        expect(resolveMediaUrl('data:text/html,<script></script>')).toBe('');
    });

    it('normalises relative paths', () => {
        expect(resolveMediaUrl('./uploads/file.mp4')).toBe('/uploads/file.mp4');
        expect(resolveMediaUrl('uploads/file.mp4')).toBe('/uploads/file.mp4');
    });

    it('preserves absolute R2 URLs', () => {
        const url = 'https://example.r2.dev/file.mp4';
        expect(resolveMediaUrl(url)).toBe(url);
    });
});

describe('safeMediaSrc', () => {
    it('returns empty string for empty input', () => {
        expect(safeMediaSrc('')).toBe('');
        expect(safeMediaSrc(null)).toBe('');
        expect(safeMediaSrc(undefined)).toBe('');
    });

    it('percent-encodes spaces and Unicode in relative paths', () => {
        const result = safeMediaSrc('/uploads/KungFu Mèo (720p, h264).mp4');
        expect(result).toBe('/uploads/KungFu%20M%C3%A8o%20(720p,%20h264).mp4');
    });

    it('preserves already percent-encoded paths without double encoding', () => {
        const input = '/uploads/KungFu%20M%C3%A8o.mp4';
        expect(safeMediaSrc(input)).toBe(input);
    });

    it('encodes absolute URLs with Unicode paths', () => {
        const result = safeMediaSrc('https://cdn.example.com/videos/Cuộc So Tài.mp4');
        expect(result).toBe('https://cdn.example.com/videos/Cu%E1%BB%99c%20So%20T%C3%A0i.mp4');
    });

    it('leaves safe absolute URLs untouched', () => {
        const url = 'https://cdn.example.com/video.mp4';
        expect(safeMediaSrc(url)).toBe(url);
    });

    it('keeps relative output relative (no origin leakage)', () => {
        const result = safeMediaSrc('/uploads/video.mp4');
        expect(result.startsWith('/')).toBe(true);
        expect(result.includes('http')).toBe(false);
    });

    it('drops blocked schemes', () => {
        const blockedJavascriptUrl = ['java', 'script:alert(1)'].join('');
        expect(safeMediaSrc(blockedJavascriptUrl)).toBe('');
    });
});
