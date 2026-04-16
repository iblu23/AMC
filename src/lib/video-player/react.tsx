'use client';

import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
} from 'react';
import { AlertCircle, Expand, Pause, Play, Volume2, VolumeX } from 'lucide-react';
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

const READY_STATE_HAVE_CURRENT_DATA = 2;
const READY_STATE_HAVE_METADATA = 1;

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
        // Loading state starts `false` and is flipped on explicit `waiting` / `loadstart`,
        // then cleared on `canplay` / `loadeddata` / `error`. This avoids the stuck
        // overlay when events fire before the effect attaches its listeners.
        const [isLoading, setIsLoading] = useState(false);
        const [hasError, setHasError] = useState(false);

        const showControls = controls !== false;

        // Derive a stable primitive key from the sources array so that re-creating the
        // `sources` array on every parent render (e.g. `sources={[{ src }]}`) does NOT
        // force us to rebuild the player and restart the network fetch.
        const sourcesKey = useMemo(
            () => sources.map((source) => `${source.type ?? ''}|${source.src}`).join('::'),
            [sources]
        );

        // Non-structural config (callbacks, poster, tracks, flags) kept in a ref so we
        // can apply changes without tearing down the player and restarting buffering.
        const latestCallbacksRef = useRef({ onPlay, onPause, onEnded, onError });
        useEffect(() => {
            latestCallbacksRef.current = { onPlay, onPause, onEnded, onError };
        }, [onPlay, onPause, onEnded, onError]);

        useEffect(() => {
            const video = videoRef.current;
            if (!video) return;

            const handleLoadedMetadata = () => {
                setDuration(Number.isFinite(video.duration) ? video.duration : 0);
                setHasError(false);
            };

            const handleReady = () => {
                setIsLoading(false);
                setHasError(false);
            };

            const handleTime = () => {
                setCurrentTime(video.currentTime || 0);
            };

            const handlePlayEvent = () => {
                setIsPlaying(true);
                setIsLoading(false);
                latestCallbacksRef.current.onPlay?.();
            };

            const handlePauseEvent = () => {
                setIsPlaying(false);
                latestCallbacksRef.current.onPause?.();
            };

            const handleEndedEvent = () => {
                setIsPlaying(false);
                latestCallbacksRef.current.onEnded?.();
            };

            const handleWaiting = () => {
                setIsLoading(true);
            };

            const handleLoadStart = () => {
                // Only show the spinner when we actually lack data; cached responses
                // never enter a real waiting state so the spinner should never appear.
                if (video.readyState < READY_STATE_HAVE_CURRENT_DATA) {
                    setIsLoading(true);
                }
            };

            const handleErrorEvent = () => {
                setIsLoading(false);
                setHasError(true);
                latestCallbacksRef.current.onError?.(video.error);
            };

            // Attach listeners FIRST so early-fired events (cached playback, HEAD
            // responses, service-worker hits) are never missed.
            video.addEventListener('loadstart', handleLoadStart);
            video.addEventListener('loadedmetadata', handleLoadedMetadata);
            video.addEventListener('loadeddata', handleReady);
            video.addEventListener('canplay', handleReady);
            video.addEventListener('canplaythrough', handleReady);
            video.addEventListener('playing', handleReady);
            video.addEventListener('timeupdate', handleTime);
            video.addEventListener('play', handlePlayEvent);
            video.addEventListener('pause', handlePauseEvent);
            video.addEventListener('ended', handleEndedEvent);
            video.addEventListener('waiting', handleWaiting);
            video.addEventListener('stalled', handleWaiting);
            video.addEventListener('error', handleErrorEvent);

            setHasError(false);
            setIsLoading(video.readyState < READY_STATE_HAVE_METADATA);

            playerRef.current = new PremiumVideoPlayer(video, {
                sources,
                tracks,
                poster,
                autoplay,
                muted,
                controls: false,
                playbackRate,
                preload,
                loop,
            });

            // If the browser already has enough data (fast network or HTTP cache),
            // no `canplay` event will fire for this source — seed state from readyState.
            if (video.readyState >= READY_STATE_HAVE_METADATA) {
                setDuration(Number.isFinite(video.duration) ? video.duration : 0);
            }
            if (video.readyState >= READY_STATE_HAVE_CURRENT_DATA) {
                setIsLoading(false);
            }

            return () => {
                video.removeEventListener('loadstart', handleLoadStart);
                video.removeEventListener('loadedmetadata', handleLoadedMetadata);
                video.removeEventListener('loadeddata', handleReady);
                video.removeEventListener('canplay', handleReady);
                video.removeEventListener('canplaythrough', handleReady);
                video.removeEventListener('playing', handleReady);
                video.removeEventListener('timeupdate', handleTime);
                video.removeEventListener('play', handlePlayEvent);
                video.removeEventListener('pause', handlePauseEvent);
                video.removeEventListener('ended', handleEndedEvent);
                video.removeEventListener('waiting', handleWaiting);
                video.removeEventListener('stalled', handleWaiting);
                video.removeEventListener('error', handleErrorEvent);
                playerRef.current = null;
            };
            // Intentionally depend on primitive keys (not object refs) so changes to
            // the sources array identity alone do NOT restart buffering.
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [sourcesKey]);

        // Apply non-structural config updates in place without recreating the player.
        useEffect(() => {
            const video = videoRef.current;
            if (!video) return;
            if (typeof poster === 'string') {
                video.poster = poster;
            }
            if (typeof autoplay === 'boolean') {
                video.autoplay = autoplay;
            }
            if (typeof loop === 'boolean') {
                video.loop = loop;
            }
            if (typeof playbackRate === 'number' && Number.isFinite(playbackRate)) {
                video.playbackRate = playbackRate;
            }
            if (typeof preload === 'string') {
                video.preload = preload;
            }
        }, [autoplay, loop, playbackRate, poster, preload]);

        const formatTime = (timeSeconds: number): string => {
            if (!Number.isFinite(timeSeconds) || timeSeconds <= 0) return '00:00';
            const total = Math.floor(timeSeconds);
            const minutes = Math.floor(total / 60)
                .toString()
                .padStart(2, '0');
            const seconds = (total % 60).toString().padStart(2, '0');
            return `${minutes}:${seconds}`;
        };

        const togglePlay = useCallback(async () => {
            const video = videoRef.current;
            if (!video) return;

            try {
                if (video.paused) {
                    await playerRef.current?.play();
                } else {
                    playerRef.current?.pause();
                }
            } catch {
                // play() may reject (e.g. autoplay policy, aborted load).
                // Surface via error state rather than leaving the spinner stuck.
                setIsLoading(false);
            }
        }, []);

        const toggleMute = useCallback(() => {
            const video = videoRef.current;
            if (!video) return;
            video.muted = !video.muted;
            setIsMuted(video.muted);
        }, []);

        const requestFullscreen = useCallback(async () => {
            const video = videoRef.current;
            if (!video || !video.parentElement) return;

            if (video.parentElement.requestFullscreen) {
                await video.parentElement.requestFullscreen();
            }
        }, []);

        const retryLoad = useCallback(() => {
            const video = videoRef.current;
            if (!video) return;
            setHasError(false);
            setIsLoading(true);
            try {
                video.load();
            } catch {
                setIsLoading(false);
            }
        }, []);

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

                {hasError && (
                    <div
                        role="alert"
                        className="pointer-events-auto absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/70 px-4 text-center text-white"
                    >
                        <AlertCircle size={28} aria-hidden />
                        <p className="text-sm">Unable to load this video.</p>
                        <button
                            type="button"
                            onClick={retryLoad}
                            className="rounded-full border border-white/40 bg-white/15 px-4 py-1 text-xs font-semibold uppercase tracking-[0.1em] transition hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {showControls && !hasError && (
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
