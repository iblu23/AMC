'use client';

import {
    forwardRef,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
} from 'react';
import { Expand, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { PremiumVideoPlayer } from './core';
import type { VideoPlayerConfig, VideoPlayerHandle, VideoPlayerTheme } from './types';

type ReactVideoPlayerProps = VideoPlayerConfig & {
    className?: string;
    ariaLabel?: string;
    ratio?: `${number}/${number}`;
    theme?: VideoPlayerTheme;
};

function handleKeyboard(video: HTMLVideoElement | null, event: KeyboardEvent<HTMLVideoElement>) {
    if (!video) return;

    if (event.key === ' ') {
        event.preventDefault();
        if (video.paused) {
            void video.play();
        } else {
            video.pause();
        }
    }

    if (event.key === 'ArrowLeft') {
        event.preventDefault();
        video.currentTime = Math.max(0, video.currentTime - 5);
    }

    if (event.key === 'ArrowRight') {
        event.preventDefault();
        video.currentTime = Math.min(
            video.duration || Number.MAX_SAFE_INTEGER,
            video.currentTime + 5
        );
    }

    if (event.key === 'ArrowUp') {
        event.preventDefault();
        video.volume = Math.min(1, video.volume + 0.1);
    }

    if (event.key === 'ArrowDown') {
        event.preventDefault();
        video.volume = Math.max(0, video.volume - 0.1);
    }
}

export const ReactVideoPlayer = forwardRef<VideoPlayerHandle, ReactVideoPlayerProps>(
    function ReactVideoPlayer(
        {
            className,
            ariaLabel,
            ratio = '16/9',
            theme,
            sources,
            tracks,
            poster,
            autoplay,
            muted,
            controls,
            playbackRate,
            preload,
            loop,
            onPlay,
            onPause,
            onEnded,
            onError,
        },
        ref
    ) {
        const videoRef = useRef<HTMLVideoElement | null>(null);
        const playerRef = useRef<PremiumVideoPlayer | null>(null);
        const [isPlaying, setIsPlaying] = useState(false);
        const [isMuted, setIsMuted] = useState(Boolean(muted));
        const [currentTime, setCurrentTime] = useState(0);
        const [duration, setDuration] = useState(0);
        const [isLoading, setIsLoading] = useState(true);

        const showControls = controls !== false;

        const config = useMemo(
            () => ({
                sources,
                tracks,
                poster,
                autoplay,
                muted,
                controls: false,
                playbackRate,
                preload,
                loop,
                onPlay,
                onPause,
                onEnded,
                onError,
            }),
            [
                autoplay,
                loop,
                muted,
                onEnded,
                onError,
                onPause,
                onPlay,
                playbackRate,
                poster,
                preload,
                sources,
                tracks,
            ]
        );

        useEffect(() => {
            const video = videoRef.current;
            if (!video) return;

            playerRef.current = new PremiumVideoPlayer(video, config);

            const handleLoaded = () => {
                setDuration(Number.isFinite(video.duration) ? video.duration : 0);
                setIsLoading(false);
            };

            const handleTime = () => {
                setCurrentTime(video.currentTime || 0);
            };

            const handlePlayState = () => {
                setIsPlaying(!video.paused);
            };

            const handleWaiting = () => {
                setIsLoading(true);
            };

            const handleCanPlay = () => {
                setIsLoading(false);
            };

            video.addEventListener('loadedmetadata', handleLoaded);
            video.addEventListener('timeupdate', handleTime);
            video.addEventListener('play', handlePlayState);
            video.addEventListener('pause', handlePlayState);
            video.addEventListener('waiting', handleWaiting);
            video.addEventListener('canplay', handleCanPlay);

            return () => {
                video.removeEventListener('loadedmetadata', handleLoaded);
                video.removeEventListener('timeupdate', handleTime);
                video.removeEventListener('play', handlePlayState);
                video.removeEventListener('pause', handlePlayState);
                video.removeEventListener('waiting', handleWaiting);
                video.removeEventListener('canplay', handleCanPlay);
                playerRef.current = null;
            };
        }, [config]);

        const formatTime = (timeSeconds: number): string => {
            if (!Number.isFinite(timeSeconds) || timeSeconds <= 0) return '00:00';
            const total = Math.floor(timeSeconds);
            const minutes = Math.floor(total / 60)
                .toString()
                .padStart(2, '0');
            const seconds = (total % 60).toString().padStart(2, '0');
            return `${minutes}:${seconds}`;
        };

        const togglePlay = async () => {
            const video = videoRef.current;
            if (!video) return;

            if (video.paused) {
                await playerRef.current?.play();
            } else {
                playerRef.current?.pause();
            }
        };

        const toggleMute = () => {
            const video = videoRef.current;
            if (!video) return;
            video.muted = !video.muted;
            setIsMuted(video.muted);
        };

        const requestFullscreen = async () => {
            const video = videoRef.current;
            if (!video || !video.parentElement) return;

            if (video.parentElement.requestFullscreen) {
                await video.parentElement.requestFullscreen();
            }
        };

        const progressPercent =
            duration > 0 ? Math.max(0, Math.min(100, (currentTime / duration) * 100)) : 0;

        useImperativeHandle(ref, () => ({
            play: async () => {
                await playerRef.current?.play();
            },
            pause: () => {
                playerRef.current?.pause();
            },
            seek: (seconds: number) => {
                playerRef.current?.seek(seconds);
            },
            getElement: () => playerRef.current?.getElement() ?? null,
        }));

        return (
            <div
                className={className}
                style={{
                    aspectRatio: ratio,
                    position: 'relative',
                    borderRadius: theme?.radius ?? '1rem',
                    border: `1px solid ${theme?.borderColor ?? 'var(--amc-video-border, #DDE2E8)'}`,
                    background: theme?.background ?? 'var(--amc-video-bg, #0F172A)',
                    overflow: 'hidden',
                }}
            >
                <video
                    ref={videoRef}
                    aria-label={ariaLabel ?? 'Procedure video player'}
                    tabIndex={0}
                    playsInline
                    onKeyDown={(event) => handleKeyboard(videoRef.current, event)}
                    style={{
                        width: '100%',
                        height: '100%',
                        display: 'block',
                        outlineColor: theme?.focusColor ?? 'var(--amc-video-focus, #1D5394)',
                    }}
                >
                    {tracks?.map((track) => (
                        <track
                            key={`${track.src}-${track.srclang}`}
                            src={track.src}
                            kind={track.kind}
                            srcLang={track.srclang}
                            label={track.label}
                            default={track.default}
                        />
                    ))}
                </video>

                {showControls && (
                    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                        <div className="pointer-events-none flex justify-end p-3">
                            {isLoading && (
                                <span
                                    className="rounded-full bg-black/65 px-3 py-1 text-xs text-white"
                                    aria-live="polite"
                                >
                                    Loading video...
                                </span>
                            )}
                        </div>

                        <div className="pointer-events-auto space-y-2 bg-gradient-to-t from-black/65 via-black/25 to-transparent p-3">
                            <div
                                className="h-1 w-full overflow-hidden rounded bg-white/30"
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={Math.round(progressPercent)}
                                aria-label="Playback progress"
                            >
                                <div
                                    className="h-full rounded bg-white transition-all duration-200 ease-in-out"
                                    style={{ width: `${progressPercent}%` }}
                                />
                            </div>

                            <div className="flex items-center justify-between gap-2 text-white">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => void togglePlay()}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-colors duration-200 ease-in-out hover:bg-white/35"
                                        aria-label={isPlaying ? 'Pause video' : 'Play video'}
                                    >
                                        {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={toggleMute}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-colors duration-200 ease-in-out hover:bg-white/35"
                                        aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                                    >
                                        {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                                    </button>
                                    <span className="text-xs tabular-nums">
                                        {formatTime(currentTime)} / {formatTime(duration)}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => void requestFullscreen()}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition-colors duration-200 ease-in-out hover:bg-white/35"
                                    aria-label="Enter fullscreen"
                                >
                                    <Expand size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }
);
