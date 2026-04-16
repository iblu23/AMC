import { describe, expect, it, vi } from 'vitest';
import { PremiumVideoPlayer } from '@/lib/video-player/core';

describe('PremiumVideoPlayer', () => {
    it('applies initial source and allows imperative controls', async () => {
        const video = document.createElement('video');
        Object.defineProperty(video, 'play', {
            value: vi.fn().mockResolvedValue(undefined),
            configurable: true,
        });
        Object.defineProperty(video, 'pause', {
            value: vi.fn(),
            configurable: true,
        });

        const player = new PremiumVideoPlayer(video, {
            sources: [{ src: 'https://cdn.example.com/file.mp4', type: 'video/mp4' }],
            controls: true,
            preload: 'metadata',
        });

        expect(video.src).toContain('https://cdn.example.com/file.mp4');

        await player.play();
        expect(video.play).toHaveBeenCalledTimes(1);

        player.pause();
        expect(video.pause).toHaveBeenCalledTimes(1);

        player.seek(12);
        expect(video.currentTime).toBe(12);
    });

    it('binds play/pause/ended/error callbacks', () => {
        const video = document.createElement('video');
        const onPlay = vi.fn();
        const onPause = vi.fn();
        const onEnded = vi.fn();
        const onError = vi.fn();

        new PremiumVideoPlayer(video, {
            sources: [{ src: '/video.mp4', type: 'video/mp4' }],
            onPlay,
            onPause,
            onEnded,
            onError,
        });

        video.dispatchEvent(new Event('play'));
        video.dispatchEvent(new Event('pause'));
        video.dispatchEvent(new Event('ended'));
        video.dispatchEvent(new Event('error'));

        expect(onPlay).toHaveBeenCalledTimes(1);
        expect(onPause).toHaveBeenCalledTimes(1);
        expect(onEnded).toHaveBeenCalledTimes(1);
        expect(onError).toHaveBeenCalledTimes(1);
    });
});
