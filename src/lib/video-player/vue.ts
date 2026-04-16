import type { VideoPlayerConfig, VideoPlayerHandle } from './types';
import { PremiumVideoPlayer } from './core';

/**
 * Framework-agnostic Vue adapter factory.
 *
 * Usage in Vue:
 * const videoEl = ref<HTMLVideoElement | null>(null)
 * const adapter = createVueVideoPlayer(config)
 * onMounted(() => adapter.mount(videoEl.value))
 */
export function createVueVideoPlayer(config: VideoPlayerConfig) {
    let handle: VideoPlayerHandle | null = null;

    return {
        mount(element: HTMLVideoElement | null) {
            if (!element) return null;
            handle = new PremiumVideoPlayer(element, config);
            return handle;
        },
        unmount() {
            handle = null;
        },
        play: async () => {
            await handle?.play();
        },
        pause: () => {
            handle?.pause();
        },
        seek: (seconds: number) => {
            handle?.seek(seconds);
        },
        getHandle: () => handle,
    };
}
