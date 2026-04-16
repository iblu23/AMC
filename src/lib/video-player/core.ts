import { safeMediaSrc } from '@/utils/mediaUrl';
import type { VideoPlayerConfig, VideoPlayerHandle, VideoSource } from './types';

function isHls(source: VideoSource): boolean {
    const type = source.type?.toLowerCase() ?? '';
    return type.includes('mpegurl') || source.src.toLowerCase().includes('.m3u8');
}

function isDash(source: VideoSource): boolean {
    const type = source.type?.toLowerCase() ?? '';
    return type.includes('dash+xml') || source.src.toLowerCase().includes('.mpd');
}

function canPlay(video: HTMLVideoElement, source: VideoSource): boolean {
    if (!source.type) return true;
    return video.canPlayType(source.type).length > 0;
}

function pickInitialSource(video: HTMLVideoElement, sources: VideoSource[]): VideoSource | null {
    const directPlayable = sources.find((source) => canPlay(video, source));
    if (directPlayable) return directPlayable;

    const hls = sources.find((source) => isHls(source));
    if (hls) return hls;

    const dash = sources.find((source) => isDash(source));
    if (dash) return dash;

    return sources[0] ?? null;
}

export class PremiumVideoPlayer implements VideoPlayerHandle {
    private readonly video: HTMLVideoElement;

    private readonly config: VideoPlayerConfig;

    constructor(video: HTMLVideoElement, config: VideoPlayerConfig) {
        this.video = video;
        this.config = config;
        this.applyConfig();
        this.bindEvents();
    }

    private applyConfig() {
        const source = pickInitialSource(this.video, this.config.sources);
        if (source) {
            // Percent-encode non-ASCII / reserved characters so the browser
            // issues a well-formed request and static file servers don't
            // 404 on names like "KungFu Mèo (720p).mp4".
            this.video.src = safeMediaSrc(source.src);
        }

        this.video.poster = this.config.poster ? safeMediaSrc(this.config.poster) : '';
        this.video.autoplay = this.config.autoplay ?? false;
        this.video.muted = this.config.muted ?? false;
        this.video.controls = this.config.controls ?? true;
        this.video.playbackRate = this.config.playbackRate ?? 1;
        this.video.preload = this.config.preload ?? 'metadata';
        this.video.loop = this.config.loop ?? false;
    }

    private bindEvents() {
        if (this.config.onPlay) {
            this.video.addEventListener('play', this.config.onPlay);
        }

        if (this.config.onPause) {
            this.video.addEventListener('pause', this.config.onPause);
        }

        if (this.config.onEnded) {
            this.video.addEventListener('ended', this.config.onEnded);
        }

        if (this.config.onError) {
            this.video.addEventListener('error', () => {
                this.config.onError?.(this.video.error);
            });
        }
    }

    async play() {
        await this.video.play();
    }

    pause() {
        this.video.pause();
    }

    seek(seconds: number) {
        const clamped = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
        this.video.currentTime = clamped;
    }

    getElement() {
        return this.video;
    }
}
